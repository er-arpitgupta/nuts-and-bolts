import { describe, expect, it } from "vitest";
import { useNotificationStore } from "@nb/commerce/notification";
import { useConsentStore } from "@/entities/consent";
import {
  newCustomerRecord,
  startSession,
  useCustomersStore,
  useSessionStore,
  type Customer,
} from "@/entities/customer";
import { giftCardActions, useGiftCardStore } from "@/entities/gift-card";
import { loyaltyActions, useLoyaltyStore } from "@/entities/loyalty";
import { notify } from "@/entities/notification";
import { useOrdersStore, type Order } from "@/entities/order";
import { usePaymentMethodStore } from "@/entities/payment-method";
import { useReviewStore } from "@/entities/review";
import { useWishlistStore } from "@/entities/wishlist";
import { deleteCustomerAccount, exportCustomerData, isConfirmationWord } from "./privacy";

const NOW = new Date("2026-12-17T12:00:00.000Z");

const order = (number: string, customerId: string | null, email: string) =>
  ({
    number,
    customerId,
    email,
    phone: "+1 512 555 0100",
    shippingAddress: { name: "Someone" },
    billingAddress: null,
    giftMessage: "Love you",
  }) as unknown as Order;

function setup() {
  const emma: Customer = newCustomerRecord(
    { name: "Emma Stone", email: "emma@example.com", passwordHash: "secret-hash" },
    NOW
  );
  const liam = newCustomerRecord({ name: "Liam Chen", email: "liam@example.com" }, NOW);
  useCustomersStore.getState().replaceAll([emma, liam]);
  startSession(emma, true, NOW.getTime());
  useOrdersStore.getState().replaceAll({
    orders: [order("ORD-1", emma.id, emma.email), order("ORD-2", liam.id, liam.email)],
    returns: [],
  });
  loyaltyActions.welcome(emma.id, NOW);
  loyaltyActions.welcome(liam.id, NOW);
  usePaymentMethodStore.getState().save({
    customerId: emma.id,
    brand: "visa",
    last4: "4242",
    expMonth: 4,
    expYear: 2030,
    holder: "Emma Stone",
  });
  giftCardActions.issue({ amount: 20, purchaserId: emma.id }, NOW);
  notify([emma.id], "welcome", {}, "/account", NOW);
  useWishlistStore.getState().add({ productId: 1, variantId: null, priceAtAdd: 9.99 });
  useReviewStore.getState().addReview({
    productId: 1,
    customerId: emma.id,
    name: "Emma",
    rating: 5,
    title: "Great",
    body: "Lovely mascara",
    fit: null,
    photos: [],
    verifiedPurchase: true,
  });
  useConsentStore.getState().acceptAll();
  return { emma, liam };
}

describe("download my data", () => {
  it("exports everything the shop keeps about the customer, without secrets", () => {
    const { emma } = setup();
    const data = exportCustomerData(emma, NOW);
    expect(data.exportedAt).toBe(NOW.toISOString());
    expect(data.profile).not.toHaveProperty("passwordHash");
    expect(data.profile).toMatchObject({ email: "emma@example.com", hasPassword: true });
    expect(data.orders.map((item) => item.number)).toEqual(["ORD-1"]);
    expect(data.savedCards).toEqual([
      {
        brand: "visa",
        last4: "4242",
        expMonth: 4,
        expYear: 2030,
        holder: "Emma Stone",
        isDefault: true,
      },
    ]);
    expect(data.rewards).toMatchObject({ balance: 200, ledger: [{ kind: "welcome" }] });
    expect(data.giftCards).toEqual([expect.objectContaining({ balance: 20, source: "purchase" })]);
    expect(data.reviews).toHaveLength(1);
    expect(data.wishlist).toHaveLength(1);
    expect(data.notifications).toHaveLength(1);
    expect(data.consent).toMatchObject({ analytics: true, marketing: true });
    expect(JSON.stringify(data)).not.toContain("secret-hash");
  });
});

describe("delete my account", () => {
  it("accepts the translated confirmation word in any case and without accents", () => {
    expect(isConfirmationWord(" delete ", "DELETE", "en-US")).toBe(true);
    expect(isConfirmationWord("loschen", "LÖSCHEN", "de-DE")).toBe(true);
    expect(isConfirmationWord("sil", "SİL", "tr-TR")).toBe(true);
    expect(isConfirmationWord("SIL", "SİL", "tr-TR")).toBe(true);
    expect(isConfirmationWord("削除", "削除", "ja-JP")).toBe(true);
    expect(isConfirmationWord("DELET", "DELETE", "en-US")).toBe(false);
    expect(isConfirmationWord("", "", "en-US")).toBe(false);
  });

  it("removes the customer's personal data, anonymises their orders and signs out", () => {
    const { emma, liam } = setup();
    expect(deleteCustomerAccount({ ...emma, isOperator: true })).toBe(false);

    expect(deleteCustomerAccount(emma)).toBe(true);

    expect(useCustomersStore.getState().customers.map((customer) => customer.id)).toEqual([
      liam.id,
    ]);
    expect(useSessionStore.getState().session).toBeNull();
    const [mine, theirs] = useOrdersStore.getState().orders;
    expect(mine).toMatchObject({
      number: "ORD-1",
      customerId: null,
      email: "",
      phone: "",
      shippingAddress: null,
      giftMessage: "",
    });
    expect(theirs).toEqual(order("ORD-2", liam.id, liam.email));
    expect(useLoyaltyStore.getState().entries.map((entry) => entry.customerId)).toEqual([liam.id]);
    expect(usePaymentMethodStore.getState().cards).toEqual([]);
    expect(useGiftCardStore.getState().cards[0]).toMatchObject({ purchaserId: null, balance: 20 });
    expect(useNotificationStore.getState().notifications).toEqual([]);
    expect(useWishlistStore.getState().items).toEqual([]);
    expect(useReviewStore.getState().reviews[0]).toMatchObject({ customerId: null, name: "" });
  });
});
