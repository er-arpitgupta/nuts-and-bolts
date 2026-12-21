import { describe, expect, it } from "vitest";
import { useNotificationStore } from "@nb/commerce/notification";
import {
  CARRIERS,
  addTracking,
  nextStatuses,
  shipOrder,
  statusNotification,
  trackingUrl,
  updateOrderStatus,
  validateTracking,
} from "./admin";
import { orderSearchText, ordersToCsv, unitCount } from "./admin-export";
import {
  decideReturnRequest,
  lineForReturn,
  receiveReturn,
  refundProblem,
  refundReturn,
  refundableAmount,
  returnValue,
} from "./admin-returns";
import { findOrder, orderActions, useOrdersStore } from "./store";
import type { Order, OrderLine, ReturnRequest } from "./types";

const line = (fields: Partial<OrderLine> = {}): OrderLine => ({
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
  ...fields,
});

const order = (number: string, fields: Partial<Order> = {}): Order => ({
  id: number.toLowerCase(),
  number,
  customerId: "cus_1",
  email: "emma@example.com",
  phone: "+1 512 555 0142",
  createdAt: "2026-12-01T10:00:00.000Z",
  status: "processing",
  lines: [
    line(),
    line({ productId: 2, title: "Lipstick", sku: "SKU-2", unitPrice: 5, quantity: 1 }),
  ],
  totals: {
    subtotal: 25,
    discount: 0,
    shipping: 5,
    giftWrap: 0,
    tax: 0,
    giftCards: 0,
    points: 0,
    total: 30,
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

const notificationsOf = (userId: string) =>
  useNotificationStore.getState().notifications.filter((item) => item.userId === userId);

const requestReturn = (orderNumber: string, quantity = 1, customerId: string | null = "cus_1") =>
  orderActions.requestReturn({
    orderNumber,
    customerId,
    lines: [{ productId: 1, variantId: null, quantity, reason: "changed_mind" }],
    comment: "",
    exchangeVariantId: null,
    refundMethod: "original",
    dropOff: "courier",
  });

describe("order workflow for operators", () => {
  it("offers delivery steps for shipped orders and collection steps for click & collect", () => {
    expect(nextStatuses(order("A"))).toEqual(["shipped", "cancelled"]);
    expect(
      nextStatuses(
        order("B", {
          fulfilment: {
            method: "click_collect",
            slot: null,
            storeId: "790100",
            estimatedDelivery: null,
          },
        })
      )
    ).toEqual(["ready_for_pickup", "cancelled"]);
    expect(nextStatuses(order("C", { status: "shipped" }))).toEqual([
      "out_for_delivery",
      "delivered",
    ]);
    expect(nextStatuses(order("D", { status: "delivered" }))).toEqual([]);
  });

  it("maps status changes to customer notifications", () => {
    expect(statusNotification(order("A"), "shipped")).toEqual({
      type: "order_shipped",
      params: { number: "A" },
      link: "/account/orders/A",
    });
    expect(
      statusNotification(
        order("B", {
          fulfilment: {
            method: "click_collect",
            slot: null,
            storeId: "790100",
            estimatedDelivery: null,
          },
        }),
        "ready_for_pickup"
      )?.params
    ).toEqual({ number: "B", store: "Anchorage" });
    expect(statusNotification(order("C"), "processing")).toBeNull();
  });

  it("updates the status, notifies signed-in customers and refunds cancellations", () => {
    useOrdersStore.getState().add(order("ORD-1"));
    useOrdersStore.getState().add(order("ORD-2", { customerId: null }));
    expect(updateOrderStatus("ORD-1", "delivered")).toEqual({ ok: false, notified: false });
    expect(updateOrderStatus("ORD-404", "shipped").ok).toBe(false);

    expect(updateOrderStatus("ORD-1", "cancelled", { note: " Out of stock " })).toEqual({
      ok: true,
      notified: true,
    });
    const cancelled = findOrder("ORD-1")!;
    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.payment.status).toBe("refunded");
    expect(cancelled.events.at(-1)).toMatchObject({
      type: "cancelled",
      by: "operator",
      note: "Out of stock",
    });
    expect(notificationsOf("cus_1")[0]).toMatchObject({ type: "order_cancelled" });

    expect(updateOrderStatus("ORD-2", "cancelled")).toEqual({ ok: true, notified: false });
    useOrdersStore.getState().add(order("ORD-3"));
    expect(updateOrderStatus("ORD-3", "cancelled", { notifyCustomer: false }).notified).toBe(false);
  });

  it("ships with tracking and tells the customer", () => {
    useOrdersStore.getState().add(order("ORD-4"));
    expect(shipOrder("ORD-4", "Pigeon", "123").ok).toBe(false);
    expect(shipOrder("ORD-404", "UPS", "123").ok).toBe(false);
    expect(shipOrder("ORD-4", "UPS", " 1z999 ")).toEqual({ ok: true, notified: true });
    const shipped = findOrder("ORD-4")!;
    expect(shipped.status).toBe("shipped");
    expect(shipped.tracking).toEqual({
      carrier: "UPS",
      number: "1Z999",
      url: "https://www.ups.com/track?tracknum=1Z999",
    });
    expect(notificationsOf("cus_1")[0]).toMatchObject({
      type: "order_shipped",
      params: { number: "ORD-4" },
    });
    expect(shipOrder("ORD-4", "UPS", "1Z999").ok).toBe(false);
    expect(addTracking("ORD-404", "UPS", "1")).toBe(false);
  });

  it("validates tracking details and links to every carrier", () => {
    expect(validateTracking("", "")).toEqual({ carrier: "required", number: "required" });
    expect(validateTracking("UPS", "x".repeat(41)).number).toBe("tooLong");
    expect(validateTracking("UPS", "12 34").number).toBe("format");
    expect(validateTracking("DHL", "JD0123")).toEqual({});
    for (const carrier of CARRIERS) expect(trackingUrl(carrier, "AB1")).toContain("AB1");
    expect(trackingUrl("Unknown", "AB1")).toContain("ups.com");
  });
});

describe("returns for operators", () => {
  it("values returned items at the price paid and caps refunds", () => {
    const delivered = order("ORD-5", { status: "delivered" });
    const request = {
      lines: [{ productId: 1, variantId: null, quantity: 2, reason: "damaged" }],
    } as Pick<ReturnRequest, "lines">;
    expect(returnValue(delivered, request)).toBe(20);
    expect(
      lineForReturn(delivered, { productId: 2, variantId: "x", quantity: 1, reason: "other" })
        ?.title
    ).toBe("Lipstick");
    expect(
      lineForReturn(delivered, { productId: 9, variantId: null, quantity: 1, reason: "other" })
    ).toBeNull();
    const refunded = {
      id: "r1",
      orderNumber: "ORD-5",
      status: "refunded",
      refundAmount: 12,
    } as ReturnRequest;
    expect(refundableAmount(delivered, [refunded])).toBe(18);
    expect(refundableAmount(delivered, [refunded], "r1")).toBe(30);
    expect(refundProblem(0, 10)).toBe("positive");
    expect(refundProblem(Number.NaN, 10)).toBe("positive");
    expect(refundProblem(10.004, 10)).toBeNull();
    expect(refundProblem(11, 10)).toBe("tooHigh");
  });

  it("approves, receives and refunds a return with notifications", () => {
    useOrdersStore.getState().add(order("ORD-6", { status: "delivered" }));
    const request = requestReturn("ORD-6", 2);
    expect(receiveReturn(request.id)).toBe(false);
    expect(refundReturn(request.id, 20, "$20.00")).toBe(false);
    expect(decideReturnRequest(request.id, true, " Approved ")).toBe(true);
    expect(decideReturnRequest(request.id, true)).toBe(false);
    expect(receiveReturn(request.id)).toBe(true);
    expect(refundReturn(request.id, 20, "$20.00")).toBe(true);
    const saved = useOrdersStore.getState().returns.find((item) => item.id === request.id)!;
    expect(saved).toMatchObject({ status: "refunded", refundAmount: 20 });
    expect(notificationsOf("cus_1").map((item) => item.type)).toEqual([
      "refund_issued",
      "return_approved",
    ]);
    expect(notificationsOf("cus_1")[0]!.params).toEqual({ amount: "$20.00" });
    expect(decideReturnRequest("missing", true)).toBe(false);
    expect(receiveReturn("missing")).toBe(false);
    expect(refundReturn("missing", 1, "$1")).toBe(false);
  });

  it("declines a return", () => {
    useOrdersStore.getState().add(order("ORD-7", { status: "delivered" }));
    const request = requestReturn("ORD-7", 1, "cus_2");
    expect(decideReturnRequest(request.id, false, "Worn")).toBe(true);
    expect(useOrdersStore.getState().returns.find((item) => item.id === request.id)?.status).toBe(
      "rejected"
    );
    expect(notificationsOf("cus_2")[0]).toMatchObject({ type: "return_rejected" });
  });
});

describe("order exports", () => {
  it("searches and exports orders", () => {
    const sample = order("ORD-8", {
      tracking: { carrier: "UPS", number: "1Z42", url: "" },
      shippingAddress: {
        id: "a",
        label: "Home",
        name: "Emma Wilson",
        company: "",
        line1: "",
        line2: "",
        city: "",
        region: "",
        postalCode: "",
        country: "US",
        phone: "",
      },
    });
    expect(orderSearchText(sample)).toContain("1Z42");
    expect(orderSearchText(sample)).toContain("Emma Wilson");
    // Orders without an address or tracking (click & collect, not shipped yet) still match.
    expect(orderSearchText(order("ORD-10"))).toMatch(/^ORD-10 emma@example\.com .* Mascara SKU-1/);
    expect(unitCount(sample)).toBe(3);
    const csv = ordersToCsv([sample, order("ORD-9", { email: "=cmd@x.com" })], {
      headers: ["Number", "Date", "Status", "Name", "Email", "Units", "Payment", "Total"],
      status: (status) => status.toUpperCase(),
      payment: (method) => method,
    });
    expect(csv.split("\n")).toEqual([
      "Number,Date,Status,Name,Email,Units,Payment,Total",
      "ORD-8,2026-12-01,PROCESSING,Emma Wilson,emma@example.com,3,card,30.00",
      "ORD-9,2026-12-01,PROCESSING,,'=cmd@x.com,3,card,30.00",
    ]);
  });
});
