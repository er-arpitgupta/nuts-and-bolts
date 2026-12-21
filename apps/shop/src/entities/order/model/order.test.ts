import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  orderActions,
  findOrder,
  lookupOrder,
  newOrderNumber,
  newReturnNumber,
  useOrdersStore,
} from "./store";
import { useCustomerOrders, useCustomerReturns, useOrder } from "./hooks";
import type { Order } from "./types";

const order = (number: string, fields: Partial<Order> = {}): Order => ({
  id: number.toLowerCase(),
  number,
  customerId: "cus_1",
  email: "Emma@Example.com",
  phone: "",
  createdAt: "2026-12-01T10:00:00.000Z",
  status: "confirmed",
  lines: [
    {
      productId: 1,
      variantId: null,
      title: "Mascara",
      variantLabel: null,
      sku: "SKU-1",
      thumbnail: "",
      category: "beauty",
      unitPrice: 10,
      compareAtPrice: null,
      quantity: 2,
      giftWrap: false,
      gift: false,
      subscription: null,
      preorderDate: null,
    },
  ],
  totals: {
    subtotal: 20,
    discount: 0,
    shipping: 0,
    giftWrap: 0,
    tax: 0,
    giftCards: 0,
    points: 0,
    total: 20,
  },
  currency: "USD",
  shippingAddress: null,
  billingAddress: null,
  fulfilment: { method: "standard", slot: null, storeId: null, estimatedDelivery: null },
  payment: { method: "card", detail: "Visa •••• 4242", instalments: 1, status: "paid" },
  promotions: [],
  giftMessage: "",
  tracking: null,
  pointsEarned: 0,
  pointsRedeemed: 0,
  events: [],
  ...fields,
});

const requestFor = (orderNumber: string, quantity: number) =>
  orderActions.requestReturn({
    orderNumber,
    customerId: "cus_1",
    lines: [{ productId: 1, variantId: null, quantity, reason: "changed_mind" }],
    comment: "",
    exchangeVariantId: null,
    refundMethod: "original",
    dropOff: "courier",
  });

describe("orders store", () => {
  it("numbers orders and returns and finds orders by number and e-mail", () => {
    useOrdersStore.getState().add(order("ORD-1"));
    expect(newOrderNumber(new Date(2026, 11, 17))).toMatch(/^ORD-261217-\d{4}$/);
    expect(newReturnNumber(new Date(2026, 11, 17))).toMatch(/^RMA-261217-\d{4}$/);
    expect(findOrder("ORD-1")?.number).toBe("ORD-1");
    expect(lookupOrder(" ord-1 ", " emma@example.com ")?.number).toBe("ORD-1");
    expect(lookupOrder("ORD-1", "someone@else.com")).toBeNull();
    expect(lookupOrder("ORD-404", "emma@example.com")).toBeNull();
  });

  it("records status changes, notes and tracking as events", () => {
    useOrdersStore.getState().add(order("ORD-2"));
    orderActions.setStatus("ORD-2", "shipped");
    orderActions.addNote("ORD-2", "Left with neighbour");
    orderActions.setTracking("ORD-2", { carrier: "UPS", number: "1Z", url: "https://ups.test/1Z" });
    const saved = findOrder("ORD-2")!;
    expect(saved.status).toBe("shipped");
    expect(saved.tracking?.number).toBe("1Z");
    expect(saved.events.map((event) => event.type)).toEqual(["shipped", "note", "tracking_added"]);
  });

  it("lets customers cancel only before the order is shipped", () => {
    useOrdersStore.getState().add(order("ORD-3"));
    useOrdersStore.getState().add(order("ORD-4", { status: "shipped" }));
    expect(orderActions.cancel("ORD-3", "Changed my mind")).toBe(true);
    expect(findOrder("ORD-3")?.status).toBe("cancelled");
    expect(findOrder("ORD-3")?.payment.status).toBe("refunded");
    expect(orderActions.cancel("ORD-4")).toBe(false);
    expect(orderActions.cancel("ORD-404")).toBe(false);
  });

  it("runs a return from request to refund and marks the order (partially) returned", () => {
    useOrdersStore.getState().add(order("ORD-5", { status: "delivered" }));
    const first = requestFor("ORD-5", 1);
    expect(first.status).toBe("requested");
    expect(findOrder("ORD-5")?.events.at(-1)?.type).toBe("return_requested");
    orderActions.decideReturn(first.id, true, "OK");
    orderActions.markReturnReceived(first.id);
    orderActions.refund(first.id, 10);
    expect(useOrdersStore.getState().returns.find((r) => r.id === first.id)?.status).toBe(
      "refunded"
    );
    expect(findOrder("ORD-5")?.status).toBe("partially_returned");
    expect(findOrder("ORD-5")?.payment.status).toBe("partially_refunded");

    const second = requestFor("ORD-5", 1);
    orderActions.refund(second.id, 10);
    expect(findOrder("ORD-5")?.status).toBe("returned");
    expect(findOrder("ORD-5")?.payment.status).toBe("refunded");
    orderActions.refund("missing", 1);

    const rejected = requestFor("ORD-5", 1);
    orderActions.decideReturn(rejected.id, false, "Worn");
    expect(useOrdersStore.getState().returns.find((r) => r.id === rejected.id)?.status).toBe(
      "rejected"
    );
  });

  it("selects a customer's orders and returns", () => {
    useOrdersStore.getState().add(order("ORD-6"));
    useOrdersStore.getState().add(order("ORD-7", { customerId: "cus_2" }));
    requestFor("ORD-6", 1);
    const { result } = renderHook(() => ({
      orders: useCustomerOrders("cus_1"),
      none: useCustomerOrders(null),
      returns: useCustomerReturns("cus_1"),
      noReturns: useCustomerReturns(undefined),
      one: useOrder("ORD-7"),
    }));
    expect(result.current.orders.map((item) => item.number)).toEqual(["ORD-6"]);
    expect(result.current.none).toEqual([]);
    expect(result.current.returns).toHaveLength(1);
    expect(result.current.noReturns).toEqual([]);
    expect(result.current.one?.customerId).toBe("cus_2");
  });
});
