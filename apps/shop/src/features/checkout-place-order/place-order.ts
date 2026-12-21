import type { MessageKey } from "@nb/platform/i18n";
import { simulateLatency } from "@nb/platform/lib/async";
import { createId } from "@nb/platform/lib/id";
import { firstName, type Address } from "@nb/commerce/account";
import { track } from "@/entities/analytics";
import { useCartStore, type CartItem, type CartTotals } from "@/entities/cart";
import { findCustomerByReferral, useCustomersStore, type Customer } from "@/entities/customer";
import { register, type RegistrationErrors } from "@/entities/customer/api/auth";
import { useGuestStore } from "@/entities/customer";
import { findGiftCard, giftCardActions } from "@/entities/gift-card";
import {
  loyaltyActions,
  loyaltySummaryOf,
  pointsForPurchase,
  type LoyaltyTier,
} from "@/entities/loyalty";
import { notify } from "@/entities/notification";
import {
  newOrderNumber,
  useOrdersStore,
  type Order,
  type OrderLine,
  type OrderPayment,
} from "@/entities/order";
import { usePaymentMethodStore, type SavedCardInput } from "@/entities/payment-method";
import type { ProductVariant, RetailProduct } from "@/entities/product";
import { usePromotionsStore, type AppliedPromotion } from "@/entities/promotion";
import { subscriptionActions } from "@/entities/subscription";
import { hasPlacedOrder } from "@/features/cart-pricing/useCartPricing";
import { claimGuestOrders } from "./claim-orders";
import { orderForAttempt, rememberAttempt, rememberSessionOrder } from "./session-orders";
import { welcomeCustomer } from "./welcome";

/** "Navy / M" with the English colour name (orders keep what was bought; screens re-translate). */
export function englishVariantLabel(variant: Pick<ProductVariant, "color" | "size"> | null) {
  if (!variant) return null;
  const color = variant.color ? variant.color[0]!.toUpperCase() + variant.color.slice(1) : null;
  return [color, variant.size].filter(Boolean).join(" / ") || null;
}

/** Snapshot of the cart lines (and free gifts) for the order. */
function orderLinesFrom(items: readonly CartItem[], gifts: readonly RetailProduct[]): OrderLine[] {
  return [
    ...items.map((item): OrderLine => ({
      productId: item.product.id,
      variantId: item.line.variantId,
      title: item.product.title,
      variantLabel: englishVariantLabel(item.variant),
      sku: item.variant?.sku ?? item.product.sku,
      thumbnail: item.product.thumbnail,
      category: item.product.category,
      unitPrice: item.unitPrice,
      compareAtPrice: item.compareAtPrice,
      quantity: item.line.quantity,
      giftWrap: item.line.giftWrap,
      gift: false,
      subscription: item.line.subscription,
      preorderDate: item.product.preorderDate,
    })),
    ...gifts.map((product): OrderLine => ({
      productId: product.id,
      variantId: null,
      title: product.title,
      variantLabel: null,
      sku: product.sku,
      thumbnail: product.thumbnail,
      category: product.category,
      unitPrice: 0,
      compareAtPrice: product.price,
      quantity: 1,
      giftWrap: false,
      gift: true,
      subscription: null,
      preorderDate: null,
    })),
  ];
}

/** How the order was paid when it was placed. */
export const paymentStatusFor = (method: OrderPayment["method"]): OrderPayment["status"] =>
  method === "klarna" || method === "afterpay"
    ? "authorized"
    : method === "cod"
      ? "pending"
      : "paid";

export const tierName = (tier: LoyaltyTier) => tier[0]!.toUpperCase() + tier.slice(1);

export interface PlaceOrderInput {
  /** One id per checkout visit: placing twice with it returns the first order (idempotent). */
  attemptId: string;
  customer: Customer | null;
  contact: { name: string; email: string; phone: string; marketing: boolean };
  /** Guests can create an account with the order. */
  createAccount: { password: string } | null;
  /** Birth date entered for an age-restricted item (saved to the account when it has none). */
  birthDate: string | null;
  items: readonly CartItem[];
  /** Sold-out lines: moved to "Saved for later" with the order. */
  unavailable: readonly CartItem[];
  gifts: readonly RetailProduct[];
  applied: readonly AppliedPromotion[];
  totals: CartTotals;
  fulfilment: Order["fulfilment"];
  shippingAddress: Address | null;
  billingAddress: Address | null;
  payment: Omit<OrderPayment, "status">;
  saveCard: Omit<SavedCardInput, "customerId"> | null;
  giftMessage: string;
}

export type PlaceOrderResult =
  | {
      ok: true;
      order: Order;
      pointsEarned: number;
      tierUpgrade: LoyaltyTier | null;
      createdAccount: boolean;
    }
  | { ok: false; error: MessageKey; fields?: RegistrationErrors };

const inFlight = new Map<string, Promise<PlaceOrderResult>>();

/**
 * Places the order: creates it, takes gift card balances and points, records promotion uses,
 * earns points (and referral rewards), starts subscriptions, saves the card, empties the cart
 * (saved-for-later stays), notifies the customer and tracks the purchase. Safe to call twice.
 */
export function placeOrder(input: PlaceOrderInput, now?: Date): Promise<PlaceOrderResult> {
  const running = inFlight.get(input.attemptId);
  if (running) return running;
  const task = run(input, now).finally(() => inFlight.delete(input.attemptId));
  inFlight.set(input.attemptId, task);
  return task;
}

async function run(input: PlaceOrderInput, now?: Date): Promise<PlaceOrderResult> {
  const placedBefore = orderForAttempt(input.attemptId);
  const existing = placedBefore
    ? useOrdersStore.getState().orders.find((order) => order.number === placedBefore)
    : null;
  if (existing)
    return {
      ok: true,
      order: existing,
      pointsEarned: existing.pointsEarned,
      tierUpgrade: null,
      createdAccount: false,
    };
  if (!input.items.length) return { ok: false, error: "checkout.error.empty" };

  await simulateLatency(900);
  const at = now ?? new Date();
  const { totals } = input;

  // Balances may have changed in another tab since the totals were computed.
  for (const tender of totals.breakdown.giftCards) {
    if (tender.amount > 0 && (findGiftCard(tender.code)?.balance ?? 0) < tender.amount)
      return { ok: false, error: "checkout.error.giftCardChanged" };
  }
  if (
    totals.breakdown.pointsRedeemed > 0 &&
    (!input.customer ||
      loyaltySummaryOf(input.customer.id).balance < totals.breakdown.pointsRedeemed)
  )
    return { ok: false, error: "checkout.error.pointsChanged" };

  let customer = input.customer;
  let createdAccount = false;
  if (!customer && input.createAccount) {
    const registered = await register({
      name: input.contact.name,
      email: input.contact.email,
      password: input.createAccount.password,
      marketing: input.contact.marketing,
      phone: input.contact.phone,
      birthDate: input.birthDate ?? "",
    });
    if (!registered.ok)
      return { ok: false, error: "checkout.error.account", fields: registered.errors };
    customer = registered.customer;
    createdAccount = true;
    welcomeCustomer(customer, "checkout");
    claimGuestOrders(customer, at);
  }

  const orders = useOrdersStore.getState().orders;
  const firstOrder = !hasPlacedOrder(orders, customer?.id ?? null, input.contact.email);
  const tierBefore = customer ? loyaltySummaryOf(customer.id).tier : "bronze";
  const merchandise = Math.max(totals.subtotal - totals.discount, 0);
  const pointsEarned = customer ? pointsForPurchase(merchandise, tierBefore) : 0;
  const number = newOrderNumber(at);
  const lines = orderLinesFrom(input.items, input.gifts);
  const method = totals.total === 0 && totals.giftCards > 0 ? "gift_card" : input.payment.method;

  const order: Order = {
    id: createId("ord"),
    number,
    customerId: customer?.id ?? null,
    email: input.contact.email.trim().toLowerCase(),
    phone: input.contact.phone.trim(),
    createdAt: at.toISOString(),
    status: "confirmed",
    lines,
    totals: {
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      giftWrap: totals.giftWrap,
      tax: totals.tax,
      giftCards: totals.giftCards,
      points: totals.points,
      total: totals.total,
    },
    currency: "USD",
    shippingAddress: input.shippingAddress,
    billingAddress: input.billingAddress,
    fulfilment: input.fulfilment,
    payment: {
      ...input.payment,
      method,
      detail: method === "gift_card" ? null : input.payment.detail,
      instalments: method === "gift_card" ? 1 : input.payment.instalments,
      status: paymentStatusFor(method),
    },
    promotions: input.applied.map(({ promotion, amount }) => ({
      id: promotion.id,
      code: promotion.code,
      amount,
    })),
    giftMessage: input.giftMessage.trim(),
    tracking: null,
    pointsEarned,
    pointsRedeemed: totals.breakdown.pointsRedeemed,
    events: [{ type: "confirmed", at: at.toISOString(), by: "customer" }],
  };

  useOrdersStore.getState().add(order);
  rememberAttempt(input.attemptId, number);
  rememberSessionOrder(number);
  usePromotionsStore.getState().recordUse(order.promotions.map((promotion) => promotion.id));
  for (const tender of totals.breakdown.giftCards)
    if (tender.amount > 0) giftCardActions.redeem(tender.code, tender.amount, number, at);

  let tierUpgrade: LoyaltyTier | null = null;
  if (customer) {
    const change = loyaltyActions.recordOrder(
      customer.id,
      { orderNumber: number, earned: pointsEarned, redeemed: totals.breakdown.pointsRedeemed },
      at
    );
    if (change.upgraded) tierUpgrade = change.after;
    if (input.birthDate && !customer.birthDate) {
      const birthDate = input.birthDate;
      useCustomersStore.getState().update(customer.id, (current) => ({ ...current, birthDate }));
    }
    subscriptionActions.create(
      input.items
        .filter((item) => item.line.subscription)
        .map((item) => ({
          customerId: customer!.id,
          productId: item.product.id,
          variantId: item.line.variantId,
          title: item.product.title,
          variantLabel: englishVariantLabel(item.variant),
          thumbnail: item.product.thumbnail,
          category: item.product.category,
          quantity: item.line.quantity,
          interval: item.line.subscription!,
          unitPrice: item.unitPrice,
          originOrderNumber: number,
        })),
      at
    );
    if (input.saveCard)
      usePaymentMethodStore.getState().save({ ...input.saveCard, customerId: customer.id });

    notify([customer.id], "order_placed", { number }, `/account/orders/${number}`, at);
    if (pointsEarned > 0)
      notify(
        [customer.id],
        "points_earned",
        { points: pointsEarned, number },
        "/account/loyalty",
        at
      );
    if (tierUpgrade)
      notify(
        [customer.id],
        "tier_upgraded",
        { tier: tierName(tierUpgrade) },
        "/account/loyalty",
        at
      );
    if (firstOrder && customer.referredBy) rewardReferrer(customer, at);
  } else {
    useGuestStore.getState().setEmail(order.email);
  }

  const cart = useCartStore.getState();
  cart.clear();
  if (input.unavailable.length)
    cart.setSaved((saved) => [
      ...saved.filter((line) => !input.unavailable.some((item) => item.line.key === line.key)),
      ...input.unavailable.map((item) => item.line),
    ]);

  track("purchase", {
    transaction_id: number,
    value: totals.breakdown.grandTotal,
    tax: totals.tax,
    shipping: totals.shipping,
    currency: "USD",
    coupon: order.promotions
      .flatMap((promotion) => (promotion.code ? [promotion.code] : []))
      .join(","),
    payment_type: order.payment.method,
    shipping_tier: order.fulfilment.method,
    items: lines.reduce((sum, line) => sum + line.quantity, 0),
    item_ids: lines.map((line) => line.productId).join(","),
  });

  return { ok: true, order, pointsEarned, tierUpgrade, createdAccount };
}

/** The friend's first order earns the referrer a bonus (once per friend). */
function rewardReferrer(customer: Customer, at: Date) {
  const referrer = findCustomerByReferral(
    useCustomersStore.getState().customers,
    customer.referredBy!
  );
  if (!referrer || referrer.id === customer.id) return;
  const reward = loyaltyActions.referral(referrer.id, { id: customer.id, name: customer.name }, at);
  if (!reward) return;
  notify(
    [referrer.id],
    "referral_rewarded",
    { name: firstName(customer.name), points: reward.points },
    "/account/loyalty",
    at
  );
  if (reward.upgraded)
    notify(
      [referrer.id],
      "tier_upgraded",
      { tier: tierName(reward.after) },
      "/account/loyalty",
      at
    );
}
