import { describe, expect, it } from "vitest";
import { useNotificationStore } from "@nb/commerce/notification";
import { newCustomerRecord, useCustomersStore } from "@/entities/customer";
import { useGiftCardStore } from "@/entities/gift-card";
import { useOrdersStore, type ReturnRequest } from "@/entities/order";
import { newSubscription, useSubscriptionStore } from "@/entities/subscription";
import {
  isAbandoned,
  sendSubscriptionReminders,
  syncStoreCredit,
  watchStoreCredit,
} from "./reminders";

const NOW = new Date(2026, 11, 17, 9);

describe("abandoned cart", () => {
  it("counts a cart with items untouched for 24 hours as abandoned", () => {
    const at = (hoursAgo: number) => new Date(NOW.getTime() - hoursAgo * 3_600_000).toISOString();
    expect(isAbandoned(2, at(24), NOW.getTime())).toBe(true);
    expect(isAbandoned(2, at(23.9), NOW.getTime())).toBe(false);
    expect(isAbandoned(0, at(48), NOW.getTime())).toBe(false);
    expect(isAbandoned(1, "not a date", NOW.getTime())).toBe(false);
  });
});

const subscription = newSubscription(
  {
    customerId: "cus_1",
    productId: 119,
    variantId: null,
    title: "Body Wash",
    variantLabel: null,
    thumbnail: "",
    category: "skin-care",
    quantity: 1,
    interval: "1m",
    unitPrice: 11.69,
    originOrderNumber: "ORD-1",
  },
  NOW
);

const refundedReturn = (number: string, fields: Partial<ReturnRequest> = {}): ReturnRequest => ({
  id: `rma_${number}`,
  number,
  orderNumber: "ORD-1",
  customerId: "cus_1",
  createdAt: NOW.toISOString(),
  lines: [{ productId: 119, variantId: null, quantity: 1, reason: "damaged" }],
  comment: "",
  exchangeVariantId: null,
  refundMethod: "store_credit",
  dropOff: "branch",
  status: "refunded",
  refundAmount: 12.65,
  events: [],
  ...fields,
});

describe("subscription reminders", () => {
  it("notifies once about each delivery in the next three days", () => {
    const due = { ...subscription, id: "sub_due", nextDelivery: "2026-12-19" };
    useSubscriptionStore
      .getState()
      .replaceAll([
        due,
        { ...due, id: "sub_later", nextDelivery: "2026-12-28" },
        { ...due, id: "sub_paused", status: "paused" },
        { ...due, id: "sub_other", customerId: "cus_2" },
      ]);

    expect(sendSubscriptionReminders("cus_1", NOW)).toBe(1);
    expect(useNotificationStore.getState().notifications).toEqual([
      expect.objectContaining({
        userId: "cus_1",
        type: "subscription_reminder",
        params: { date: "Dec 19, 2026", name: "Body Wash" },
        link: "/account/subscriptions",
      }),
    ]);
    expect(sendSubscriptionReminders("cus_1", NOW)).toBe(0);
    expect(useSubscriptionStore.getState().subscriptions[0]!.remindedFor).toBe("2026-12-19");
  });
});

describe("store credit", () => {
  it("issues a gift card once for each return refunded as store credit", () => {
    useCustomersStore
      .getState()
      .replaceAll([
        { ...newCustomerRecord({ name: "Emma", email: "e@example.com" }), id: "cus_1" },
      ]);
    useOrdersStore.getState().replaceAll({
      orders: [],
      returns: [
        refundedReturn("RMA-1"),
        refundedReturn("RMA-2", { refundMethod: "original" }),
        refundedReturn("RMA-3", { status: "received" }),
        refundedReturn("RMA-4", { customerId: null }),
      ],
    });

    expect(syncStoreCredit()).toBe(1);
    expect(syncStoreCredit()).toBe(0);
    expect(useGiftCardStore.getState().cards).toEqual([
      expect.objectContaining({
        source: "store_credit",
        ownerId: "cus_1",
        recipientName: "Emma",
        balance: 12.65,
        returnNumber: "RMA-1",
      }),
    ]);
  });

  it("keeps watching for refunds made while the shop is open", () => {
    const stop = watchStoreCredit();
    useOrdersStore.getState().addReturn(refundedReturn("RMA-5"));
    expect(useGiftCardStore.getState().cards).toHaveLength(1);
    stop();
    useOrdersStore.getState().addReturn(refundedReturn("RMA-6"));
    expect(useGiftCardStore.getState().cards).toHaveLength(1);
  });
});
