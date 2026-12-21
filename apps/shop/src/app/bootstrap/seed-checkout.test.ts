import { describe, expect, it } from "vitest";
import { newCustomerRecord } from "@/entities/customer";
import { findGiftCard, isGiftCardCode } from "@/entities/gift-card";
import { loyaltySummaryOf, useLoyaltyStore } from "@/entities/loyalty";
import { useOrdersStore } from "@/entities/order";
import { usePaymentMethodStore } from "@/entities/payment-method";
import { useSubscriptionStore } from "@/entities/subscription";
import type { SeedContext } from "./seed";
import { DEMO_GIFT_CARD, seedCheckout } from "./seed-checkout";
import { seedOrders } from "./seed-orders";

const now = new Date("2026-12-17T12:00:00.000Z");
const customer = (name: string) => newCustomerRecord({ name, email: `${name}@example.com` }, now);
const context: SeedContext = {
  now,
  customers: {
    emma: customer("emma"),
    liam: customer("liam"),
    sofia: customer("sofia"),
    operator: customer("olivia"),
  },
};

describe("checkout seed", () => {
  it("gives Emma rewards matching her orders, saved cards, a gift card and a subscription", async () => {
    seedOrders(context);
    await seedCheckout(context);
    const { emma, liam } = context.customers;

    const emmaOrders = useOrdersStore
      .getState()
      .orders.filter((order) => order.customerId === emma.id && order.pointsEarned > 0);
    const earned = useLoyaltyStore
      .getState()
      .entries.filter((entry) => entry.customerId === emma.id && entry.kind === "earn");
    expect(earned.map((entry) => [entry.orderNumber, entry.points]).sort()).toEqual(
      emmaOrders.map((order) => [order.number, order.pointsEarned]).sort()
    );
    expect(loyaltySummaryOf(emma.id)).toMatchObject({
      lifetime: 1420,
      balance: 1420,
      tier: "silver",
    });
    expect(loyaltySummaryOf(liam.id).balance).toBe(200);

    expect(usePaymentMethodStore.getState().cards).toEqual([
      expect.objectContaining({ customerId: emma.id, last4: "4242", isDefault: true }),
      expect.objectContaining({ customerId: emma.id, last4: "4444", brand: "mastercard" }),
    ]);
    expect(isGiftCardCode(DEMO_GIFT_CARD)).toBe(true);
    expect(findGiftCard(DEMO_GIFT_CARD)).toMatchObject({ balance: 50, initialBalance: 50 });
    expect(useSubscriptionStore.getState().subscriptions).toEqual([
      expect.objectContaining({
        customerId: emma.id,
        status: "active",
        interval: "1m",
        originOrderNumber: "ORD-SEED-1004",
      }),
    ]);
  });
});
