import { describe, expect, it } from "vitest";
import type { Order, OrderEvent, OrderLine, ReturnRequest } from "@/entities/order";
import {
  canCancel,
  canReturn,
  lastEvent,
  orderProgress,
  receivedAt,
  returnDeadline,
  returnableQuantities,
  returnedUnits,
  trackingProgress,
  variantParts,
  variantText,
} from "./order-view";

const DAY = 86_400_000;
const T = new Date(2026, 11, 1, 10).getTime();
const at = (offset: number) => new Date(T + offset).toISOString();
const event = (type: OrderEvent["type"], offset: number): OrderEvent => ({
  type,
  at: at(offset),
  by: "operator",
});
const delivery: Order["fulfilment"] = {
  method: "standard",
  slot: null,
  storeId: null,
  estimatedDelivery: null,
};
const pickup: Order["fulfilment"] = { ...delivery, method: "click_collect", storeId: "austin" };

const line = (productId: number, variantId: string | null, quantity: number): OrderLine => ({
  productId,
  variantId,
  title: `Product ${productId}`,
  variantLabel: null,
  sku: `SKU-${productId}`,
  thumbnail: "",
  category: "beauty",
  unitPrice: 10,
  compareAtPrice: null,
  quantity,
  giftWrap: false,
  gift: false,
  subscription: null,
  preorderDate: null,
});

describe("order progress", () => {
  it("follows the delivery or the pick-up journey", () => {
    expect(orderProgress({ status: "cancelled", fulfilment: delivery })).toBeNull();
    expect(orderProgress({ status: "confirmed", fulfilment: delivery })).toEqual({
      steps: ["placed", "processing", "shipped", "out_for_delivery", "delivered"],
      current: 1,
    });
    expect(orderProgress({ status: "shipped", fulfilment: delivery })?.current).toBe(2);
    expect(orderProgress({ status: "delivered", fulfilment: delivery })?.current).toBe(5);
    expect(orderProgress({ status: "ready_for_pickup", fulfilment: pickup })).toEqual({
      steps: ["placed", "processing", "ready_for_pickup", "collected"],
      current: 2,
    });
    expect(orderProgress({ status: "collected", fulfilment: pickup })?.current).toBe(4);
  });

  it("moves a shipped parcel along as the delivery date approaches", () => {
    const shipped = {
      status: "shipped" as const,
      createdAt: at(-DAY),
      events: [event("shipped", 0)],
      fulfilment: { ...delivery, estimatedDelivery: at(4 * DAY) },
    };
    expect(trackingProgress(shipped, T)).toEqual({ stage: "label_created", percent: 10 });
    expect(trackingProgress(shipped, T + 2 * DAY)).toEqual({ stage: "in_transit", percent: 40 });
    expect(trackingProgress(shipped, T + 3 * DAY)).toEqual({ stage: "at_depot", percent: 55 });
    expect(trackingProgress(shipped, T + 9 * DAY)).toEqual({ stage: "at_depot", percent: 70 });
    // No shipping event or date: three days from the order.
    expect(
      trackingProgress({ ...shipped, events: [], fulfilment: delivery }, T + 0.5 * DAY)
    ).toEqual({ stage: "in_transit", percent: 40 });
    expect(trackingProgress({ ...shipped, status: "out_for_delivery" }, T)).toEqual({
      stage: "out_for_delivery",
      percent: 85,
    });
    expect(trackingProgress({ ...shipped, status: "partially_returned" }, T)).toEqual({
      stage: "delivered",
      percent: 100,
    });
    expect(trackingProgress({ ...shipped, status: "processing" }, T)).toBeNull();
  });
});

describe("cancel and return rules", () => {
  it("allows returns for 30 days after delivery or collection", () => {
    const delivered = {
      status: "delivered" as const,
      events: [event("shipped", -2 * DAY), event("delivered", 0)],
    };
    expect(receivedAt(delivered)).toBe(at(0));
    expect(returnDeadline(delivered)?.getTime()).toBe(T + 30 * DAY);
    expect(canReturn(delivered, T + 29 * DAY)).toBe(true);
    expect(canReturn(delivered, T + 31 * DAY)).toBe(false);
    expect(canReturn({ ...delivered, status: "shipped" }, T)).toBe(false);
    expect(canReturn({ status: "delivered", events: [] }, T)).toBe(false);
    expect(returnDeadline({ events: [] })).toBeNull();
    expect(receivedAt({ events: [event("collected", DAY)] })).toBe(at(DAY));
    expect(lastEvent({ events: [event("note", 0), event("note", DAY)] }, "note")?.at).toBe(at(DAY));
  });

  it("allows cancelling until the order is packed", () => {
    expect(canCancel({ status: "processing" })).toBe(true);
    expect(canCancel({ status: "shipped" })).toBe(false);
  });

  it("counts the units left to return and the units returned", () => {
    const order = {
      number: "ORD-1",
      lines: [line(1, null, 2), line(85, "85:navy:M", 1), { ...line(118, null, 1), gift: true }],
    };
    const request = (
      orderNumber: string,
      status: ReturnRequest["status"],
      productId: number,
      variantId: string | null,
      quantity: number
    ) => ({
      orderNumber,
      status,
      lines: [{ productId, variantId, quantity, reason: "damaged" as const }],
    });
    const returns = [
      request("ORD-1", "requested", 1, null, 1),
      request("ORD-1", "rejected", 85, "85:navy:M", 1),
      request("ORD-1", "refunded", 85, "85:navy:M", 1),
      request("ORD-2", "refunded", 1, null, 2),
    ];
    expect(returnableQuantities(order, returns)).toEqual(
      new Map([
        ["1|", 1],
        ["85|85:navy:M", 0],
      ])
    );
    expect(returnedUnits(order, returns, { productId: 85, variantId: "85:navy:M" })).toBe(1);
    expect(returnedUnits(order, returns, { productId: 1, variantId: null })).toBe(0);
  });
});

describe("variant labels", () => {
  it("reads colour and size from the variant id to show them in the current language", () => {
    expect(variantParts("85:navy:M")).toEqual({ color: "navy", size: "M" });
    expect(variantParts("85:-:M")).toEqual({ color: null, size: "M" });
    expect(variantParts("85:navy")).toEqual({ color: "navy", size: null });
    expect(variantParts(null)).toEqual({ color: null, size: null });
    const label = (id: string) => id.toUpperCase();
    expect(variantText({ variantId: "85:navy:M", variantLabel: "Navy / M" }, label)).toBe(
      "NAVY / M"
    );
    expect(variantText({ variantId: null, variantLabel: "Gift set" }, label)).toBe("Gift set");
  });
});
