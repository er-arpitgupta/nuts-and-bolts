import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { EMPTY_ADDRESS, type Address } from "@nb/commerce/account";
import { useNotificationStore } from "@nb/commerce/notification";
import type { RawProduct } from "@nb/commerce/product";
import { useAnalyticsStore } from "@/entities/analytics";
import {
  addLine,
  computeTotals,
  hydrateCart,
  totalsLines,
  useCartStore,
  type CartLine,
  type TotalsInput,
} from "@/entities/cart";
import { useConsentStore } from "@/entities/consent";
import {
  newCustomerRecord,
  useCustomersStore,
  useGuestStore,
  type Customer,
} from "@/entities/customer";
import { findGiftCard, giftCardActions } from "@/entities/gift-card";
import { loyaltyActions, loyaltySummaryOf, pointsForPurchase } from "@/entities/loyalty";
import { useOrdersStore, type Order } from "@/entities/order";
import { usePaymentMethodStore } from "@/entities/payment-method";
import { normalizeRetailProduct } from "@/entities/product/model/normalize";
import { demoPromotions, usePromotionsStore } from "@/entities/promotion";
import { useSubscriptionStore } from "@/entities/subscription";
import { claimGuestOrders } from "./claim-orders";
import {
  englishVariantLabel,
  paymentStatusFor,
  placeOrder,
  tierName,
  type PlaceOrderInput,
  type PlaceOrderResult,
} from "./place-order";
import { isSessionOrder } from "./session-orders";

const products = (catalog as { products: RawProduct[] }).products.map(normalizeRetailProduct);
const byId = new Map(products.map((product) => [product.id, product]));
const NOW = new Date("2026-12-17T12:00:00.000Z");
const ADDRESS: Address = {
  ...EMPTY_ADDRESS,
  id: "checkout",
  name: "Alex Morgan",
  line1: "350 5th Ave",
  city: "New York",
  region: "NY",
  postalCode: "10118",
};
const shirt = byId.get(85)!;
const shirtVariant = shirt.variants.find((variant) => variant.stock > 2)!;
const GIFT_CODE = "TEST-CARD-0000-0025";

const line = (productId: number, options: Parameters<typeof addLine>[2] = {}) =>
  addLine([], byId.get(productId)!, options, NOW)[0]!;

/** A checkout of `cartLines` (sold-out lines go to `unavailable`) paid by card. */
function checkout(
  cartLines: CartLine[],
  {
    totals = {},
    ...overrides
  }: Omit<Partial<PlaceOrderInput>, "totals"> & { totals?: Omit<TotalsInput, "lines"> } = {}
): PlaceOrderInput {
  const items = hydrateCart(cartLines, byId, [], NOW.getTime());
  const available = items.filter((item) => item.available);
  useCartStore.setState({ lines: cartLines, codes: ["SAVE20"], giftMessage: "Enjoy!" });
  return {
    attemptId: "chk_test",
    customer: null,
    contact: { name: "Alex Morgan", email: " Alex@Example.com ", phone: "", marketing: false },
    createAccount: null,
    birthDate: null,
    items: available,
    unavailable: items.filter((item) => !item.available),
    gifts: [],
    applied: [],
    totals: computeTotals({ lines: totalsLines(available), ...totals }),
    fulfilment: { method: "standard", slot: null, storeId: null, estimatedDelivery: "2026-12-23" },
    shippingAddress: ADDRESS,
    billingAddress: ADDRESS,
    payment: { method: "card", detail: "Visa •••• 4242", instalments: 1 },
    saveCard: null,
    giftMessage: " Enjoy! ",
    ...overrides,
  };
}

function addCustomer(fields: Partial<Customer> = {}): Customer {
  const customer = newCustomerRecord(
    { name: "Emma Stone", email: "emma@example.com", ...fields },
    NOW
  );
  useCustomersStore.getState().add(customer);
  return customer;
}

const notificationsOf = (userId: string) =>
  useNotificationStore
    .getState()
    .notifications.filter((item) => item.userId === userId)
    .map((item) => item.type);

function success(result: PlaceOrderResult): Extract<PlaceOrderResult, { ok: true }> {
  if (!result.ok) throw new Error(result.error);
  return result;
}

const placed = (result: PlaceOrderResult): Order => success(result).order;

describe("placeOrder", () => {
  it("places a guest order with a snapshot of the cart and empties the cart", async () => {
    const promotions = demoPromotions(NOW.getTime());
    usePromotionsStore.getState().replaceAll(promotions);
    const save20 = promotions.find((promotion) => promotion.code === "SAVE20")!;
    const soldOut: CartLine = { ...line(100), key: "153||", productId: 153 };
    const savedLine = line(120);
    useCartStore.setState({ saved: [savedLine] });
    useConsentStore.getState().acceptAll();
    const input = checkout(
      [{ ...line(85, { variantId: shirtVariant.id, quantity: 2 }), giftWrap: true }, soldOut],
      { applied: [{ promotion: save20, amount: 20 }], totals: { discount: 20 } }
    );

    const result = await placeOrder(input, NOW);
    const order = placed(result);

    expect(result).toMatchObject({ pointsEarned: 0, tierUpgrade: null, createdAccount: false });
    expect(order).toMatchObject({
      customerId: null,
      email: "alex@example.com",
      status: "confirmed",
      giftMessage: "Enjoy!",
      promotions: [{ id: save20.id, code: "SAVE20", amount: 20 }],
      payment: { method: "card", detail: "Visa •••• 4242", status: "paid" },
      totals: { discount: 20, giftWrap: 4.99, total: input.totals.total },
      pointsEarned: 0,
      events: [{ type: "confirmed", by: "customer" }],
    });
    expect(order.number).toMatch(/^ORD-/);
    expect(order.lines).toEqual([
      expect.objectContaining({
        productId: 85,
        variantId: shirtVariant.id,
        variantLabel: englishVariantLabel(shirtVariant),
        quantity: 2,
        giftWrap: true,
        gift: false,
      }),
    ]);
    expect(useOrdersStore.getState().orders).toEqual([order]);
    expect(usePromotionsStore.getState().promotions.find((p) => p.id === save20.id)!.uses).toBe(
      save20.uses + 1
    );
    // The cart is emptied; saved-for-later stays and the sold-out line joins it.
    expect(useCartStore.getState()).toMatchObject({ lines: [], codes: [], giftMessage: "" });
    expect(useCartStore.getState().saved.map((saved) => saved.productId)).toEqual([120, 153]);
    expect(isSessionOrder(order.number)).toBe(true);
    expect(useGuestStore.getState().email).toBe("alex@example.com");
    expect(useAnalyticsStore.getState().events.at(-1)).toMatchObject({
      name: "purchase",
      props: { transaction_id: order.number, coupon: "SAVE20", payment_type: "card" },
    });
  });

  it("is safe to submit twice: the same attempt returns the first order", async () => {
    const input = checkout([line(100)]);
    const [first, second] = await Promise.all([placeOrder(input, NOW), placeOrder(input, NOW)]);
    expect(placed(second).number).toBe(placed(first).number);
    useCartStore.setState({ lines: [line(100)] });
    const retry = placed(await placeOrder(input, NOW));
    expect(retry.number).toBe(placed(first).number);
    expect(useOrdersStore.getState().orders).toHaveLength(1);
  });

  it("refuses an empty cart", async () => {
    expect(await placeOrder(checkout([]), NOW)).toEqual({
      ok: false,
      error: "checkout.error.empty",
    });
  });

  it("takes gift cards and points, earns points, starts subscriptions and saves the card", async () => {
    const customer = addCustomer();
    loyaltyActions.welcome(customer.id, NOW);
    loyaltyActions.recordOrder(customer.id, { orderNumber: "OLD", earned: 1290, redeemed: 0 });
    giftCardActions.issue({ amount: 25, code: GIFT_CODE }, NOW);
    const input = checkout(
      [line(119, { subscription: "1m", quantity: 2 }), line(85, { variantId: shirtVariant.id })],
      {
        customer,
        birthDate: "1990-05-01",
        saveCard: { brand: "visa", last4: "4242", expMonth: 4, expYear: 2030, holder: "Emma" },
        totals: {
          points: 500,
          pointsBalance: 1490,
          giftCards: [{ code: GIFT_CODE, balance: 25 }],
        },
      }
    );
    const merchandise = input.totals.subtotal;

    const result = await placeOrder(input, NOW);
    const order = placed(result);

    const earned = pointsForPurchase(merchandise, "silver");
    expect(result).toMatchObject({ pointsEarned: earned, tierUpgrade: "gold" });
    expect(order).toMatchObject({
      customerId: customer.id,
      pointsEarned: earned,
      pointsRedeemed: 500,
      totals: { points: 5, giftCards: 25 },
    });
    expect(findGiftCard(GIFT_CODE)?.balance).toBe(0);
    expect(loyaltySummaryOf(customer.id)).toMatchObject({
      balance: 1490 - 500 + earned,
      tier: "gold",
    });
    expect(useSubscriptionStore.getState().subscriptions).toEqual([
      expect.objectContaining({
        customerId: customer.id,
        productId: 119,
        quantity: 2,
        interval: "1m",
        originOrderNumber: order.number,
      }),
    ]);
    expect(usePaymentMethodStore.getState().cards).toEqual([
      expect.objectContaining({ customerId: customer.id, last4: "4242", brand: "visa" }),
    ]);
    expect(useCustomersStore.getState().customers[0]!.birthDate).toBe("1990-05-01");
    expect(notificationsOf(customer.id)).toEqual(
      expect.arrayContaining(["order_placed", "points_earned", "tier_upgraded"])
    );
  });

  it("pays with gift cards only when they cover the whole order", async () => {
    giftCardActions.issue({ amount: 500, code: GIFT_CODE }, NOW);
    const input = checkout([line(100)], {
      totals: { giftCards: [{ code: GIFT_CODE, balance: 500 }] },
    });
    const order = placed(await placeOrder(input, NOW));
    expect(order.totals.total).toBe(0);
    expect(order.payment).toEqual({
      method: "gift_card",
      detail: null,
      instalments: 1,
      status: "paid",
    });
  });

  it("re-checks gift card and points balances before charging", async () => {
    giftCardActions.issue({ amount: 10, code: GIFT_CODE }, NOW);
    const cardInput = checkout([line(100)], {
      totals: { giftCards: [{ code: GIFT_CODE, balance: 25 }] },
    });
    expect(await placeOrder(cardInput, NOW)).toMatchObject({
      ok: false,
      error: "checkout.error.giftCardChanged",
    });

    const customer = addCustomer();
    const pointsInput = checkout([line(100)], {
      attemptId: "chk_points",
      customer,
      totals: { points: 300, pointsBalance: 300 },
    });
    expect(await placeOrder(pointsInput, NOW)).toMatchObject({
      ok: false,
      error: "checkout.error.pointsChanged",
    });
    expect(useOrdersStore.getState().orders).toEqual([]);
  });

  it("creates an account for a guest and links their earlier guest orders", async () => {
    const earlier = placed(await placeOrder(checkout([line(100)], { attemptId: "chk_1" }), NOW));
    const input = checkout([line(120)], {
      attemptId: "chk_2",
      createAccount: { password: "Secret123" },
      contact: { name: "Alex Morgan", email: "alex@example.com", phone: "", marketing: true },
    });

    const result = await placeOrder(input, NOW);
    const order = placed(result);

    const customer = useCustomersStore.getState().customers[0]!;
    expect(result).toMatchObject({ createdAccount: true });
    expect(customer).toMatchObject({ email: "alex@example.com", marketing: { email: true } });
    expect(order.customerId).toBe(customer.id);
    expect(useOrdersStore.getState().orders.find((o) => o.number === earlier.number)).toMatchObject(
      { customerId: customer.id, pointsEarned: pointsForPurchase(earlier.totals.subtotal) }
    );
    expect(notificationsOf(customer.id)).toEqual(expect.arrayContaining(["welcome"]));
    // Welcome bonus + the earlier order + this order.
    expect(loyaltySummaryOf(customer.id).balance).toBe(
      200 + pointsForPurchase(earlier.totals.subtotal) + success(result).pointsEarned
    );
  });

  it("reports registration problems without placing the order", async () => {
    addCustomer({ email: "alex@example.com" });
    const input = checkout([line(100)], { createAccount: { password: "Secret123" } });
    expect(await placeOrder(input, NOW)).toMatchObject({
      ok: false,
      error: "checkout.error.account",
      fields: { email: "validation.emailTaken" },
    });
    expect(useOrdersStore.getState().orders).toEqual([]);
  });

  it("rewards the referrer once, on the friend's first order", async () => {
    const referrer = addCustomer({ name: "Liam Chen", email: "liam@example.com" });
    const friend = addCustomer({ referredBy: referrer.referralCode });
    await placeOrder(checkout([line(100)], { attemptId: "chk_a", customer: friend }), NOW);
    await placeOrder(checkout([line(100)], { attemptId: "chk_b", customer: friend }), NOW);
    expect(loyaltySummaryOf(referrer.id).balance).toBe(250);
    expect(notificationsOf(referrer.id)).toEqual(["referral_rewarded"]);
  });
});

describe("order details", () => {
  it("labels variants in English and sets the payment status by method", () => {
    expect(englishVariantLabel({ color: "navy", size: "M" })).toBe("Navy / M");
    expect(englishVariantLabel({ color: null, size: "42" })).toBe("42");
    expect(englishVariantLabel({ color: null, size: null })).toBeNull();
    expect(englishVariantLabel(null)).toBeNull();
    expect(paymentStatusFor("klarna")).toBe("authorized");
    expect(paymentStatusFor("cod")).toBe("pending");
    expect(paymentStatusFor("ideal")).toBe("paid");
    expect(tierName("platinum")).toBe("Platinum");
  });

  it("does not claim cancelled orders' points or other people's orders", async () => {
    const order = placed(await placeOrder(checkout([line(100)]), NOW));
    useOrdersStore.getState().update(order.number, (current) => ({
      ...current,
      status: "cancelled",
    }));
    const other = addCustomer({ email: "someone@example.com" });
    expect(claimGuestOrders(other, NOW)).toEqual([]);
    const customer = addCustomer({ email: "alex@example.com" });
    expect(claimGuestOrders(customer, NOW)).toEqual([order.number]);
    expect(useOrdersStore.getState().orders[0]).toMatchObject({
      customerId: customer.id,
      pointsEarned: 0,
    });
  });
});
