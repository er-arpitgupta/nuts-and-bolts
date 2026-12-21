import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { useNotificationStore } from "@nb/commerce/notification";
import type { RawProduct } from "@nb/commerce/product";
import { useCartStore } from "@/entities/cart";
import { findGiftCard, giftCardActions } from "@/entities/gift-card";
import { loyaltyActions, loyaltySummaryOf } from "@/entities/loyalty";
import { findOrder, useOrdersStore, type Order, type OrderLine } from "@/entities/order";
import { normalizeRetailProduct } from "@/entities/product/model/normalize";
import { subscriptionActions, useSubscriptionStore } from "@/entities/subscription";
import { buyAgain, cancelOrder, estimatedRefund, requestReturn } from "./order-actions";

const products = (catalog as { products: RawProduct[] }).products.map(normalizeRetailProduct);
const byId = new Map(products.map((product) => [product.id, product]));
const NOW = new Date("2026-12-17T12:00:00.000Z");
const NUMBER = "ORD-261217-0001";
const GIFT_CODE = "TEST-CARD-0000-0050";
const shirt = byId.get(85)!;
const variant = shirt.variants.find((candidate) => candidate.stock > 2)!;

function orderLine(productId: number, fields: Partial<OrderLine> = {}): OrderLine {
  const product = byId.get(productId);
  return {
    productId,
    variantId: null,
    title: product?.title ?? "Retired product",
    variantLabel: null,
    sku: product?.sku ?? "OLD-1",
    thumbnail: product?.thumbnail ?? "",
    category: product?.category ?? "beauty",
    unitPrice: product?.price ?? 10,
    compareAtPrice: null,
    quantity: 1,
    giftWrap: false,
    gift: false,
    subscription: null,
    preorderDate: null,
    ...fields,
  };
}

function addOrder(fields: Partial<Order> = {}): Order {
  const order: Order = {
    id: "ord_1",
    number: NUMBER,
    customerId: "cus_1",
    email: "emma@example.com",
    phone: "",
    createdAt: NOW.toISOString(),
    status: "confirmed",
    lines: [orderLine(100)],
    totals: {
      subtotal: 100,
      discount: 10,
      shipping: 5.99,
      giftWrap: 0,
      tax: 7.43,
      giftCards: 20,
      points: 1,
      total: 82.42,
    },
    currency: "USD",
    shippingAddress: null,
    billingAddress: null,
    fulfilment: { method: "standard", slot: null, storeId: null, estimatedDelivery: null },
    payment: { method: "card", detail: "Visa •••• 4242", instalments: 1, status: "paid" },
    promotions: [],
    giftMessage: "",
    tracking: null,
    pointsEarned: 90,
    pointsRedeemed: 100,
    events: [],
    ...fields,
  };
  useOrdersStore.getState().add(order);
  return order;
}

const notifications = () =>
  useNotificationStore.getState().notifications.map((item) => [item.userId, item.type]);

describe("cancelOrder", () => {
  it("cancels the order and gives back gift card money and points, and stops subscriptions", () => {
    addOrder();
    giftCardActions.issue({ amount: 50, code: GIFT_CODE }, NOW);
    giftCardActions.redeem(GIFT_CODE, 20, NUMBER, NOW);
    loyaltyActions.welcome("cus_1", NOW);
    loyaltyActions.recordOrder("cus_1", { orderNumber: NUMBER, earned: 90, redeemed: 100 }, NOW);
    subscriptionActions.create(
      [
        {
          customerId: "cus_1",
          productId: 119,
          variantId: null,
          title: "Body wash",
          variantLabel: null,
          thumbnail: "",
          category: "skin-care",
          quantity: 1,
          interval: "1m",
          unitPrice: 11.69,
          originOrderNumber: NUMBER,
        },
      ],
      NOW
    );
    expect(loyaltySummaryOf("cus_1").balance).toBe(190);

    expect(cancelOrder(NUMBER, "Ordered by mistake")).toBe(true);

    expect(findOrder(NUMBER)).toMatchObject({
      status: "cancelled",
      payment: { status: "refunded" },
      events: [{ type: "cancelled", by: "customer", note: "Ordered by mistake" }],
    });
    expect(findGiftCard(GIFT_CODE)?.balance).toBe(50);
    expect(loyaltySummaryOf("cus_1").balance).toBe(200);
    expect(useSubscriptionStore.getState().subscriptions[0]!.status).toBe("cancelled");
    expect(notifications()).toEqual([["cus_1", "order_cancelled"]]);
    // Only once.
    expect(cancelOrder(NUMBER)).toBe(false);
    expect(findGiftCard(GIFT_CODE)?.balance).toBe(50);
  });

  it("refuses orders that are on their way or unknown", () => {
    addOrder({ status: "shipped" });
    expect(cancelOrder(NUMBER)).toBe(false);
    expect(cancelOrder("ORD-000000-0000")).toBe(false);
    expect(findOrder(NUMBER)?.status).toBe("shipped");
    expect(notifications()).toEqual([]);
  });
});

describe("buyAgain", () => {
  it("adds the lines that can still be bought, within today's limits", () => {
    const order = addOrder({
      lines: [
        orderLine(85, { variantId: variant.id, quantity: 2 }),
        orderLine(100, { quantity: 99 }),
        orderLine(118, { gift: true, unitPrice: 0 }),
        orderLine(99_999),
        orderLine(85, { variantId: "85:gone:XXL" }),
        orderLine(153),
      ],
    });
    const max = Math.min(byId.get(100)!.maxPerOrder, byId.get(100)!.stock);

    expect(buyAgain(order, byId)).toBe(2 + max);
    expect(
      useCartStore.getState().lines.map((line) => [line.productId, line.variantId, line.quantity])
    ).toEqual([
      [85, variant.id, 2],
      [100, null, max],
    ]);
  });
});

describe("returns", () => {
  it("files a return request and lets the customer know", () => {
    addOrder({ status: "delivered" });
    const request = requestReturn({
      orderNumber: NUMBER,
      customerId: "cus_1",
      lines: [{ productId: 100, variantId: null, quantity: 1, reason: "damaged" }],
      comment: "Cracked case",
      exchangeVariantId: null,
      refundMethod: "store_credit",
      dropOff: "courier",
    });
    expect(request).toMatchObject({ status: "requested", refundMethod: "store_credit" });
    expect(request.number).toMatch(/^RMA-/);
    expect(useOrdersStore.getState().returns).toEqual([request]);
    expect(findOrder(NUMBER)!.events.at(-1)).toMatchObject({
      type: "return_requested",
      note: request.number,
    });
    expect(notifications()).toEqual([["cus_1", "return_requested"]]);
  });

  it("estimates the refund: the lines' price less their share of discounts, plus tax", () => {
    const order = addOrder({
      lines: [orderLine(100, { unitPrice: 60 }), orderLine(85, { unitPrice: 20, quantity: 2 })],
    });
    const line = (productId: number, quantity = 1) => ({
      productId,
      variantId: null,
      quantity,
      reason: "changed_mind" as const,
    });
    // 60 − 6 (60 % of the discount) + 4.458 (60 % of the tax).
    expect(estimatedRefund(order, [line(100)])).toBe(58.46);
    expect(estimatedRefund(order, [line(100), line(85, 2)])).toBe(97.43);
    expect(estimatedRefund(order, [line(4)])).toBe(0);
    expect(
      estimatedRefund({ ...order, totals: { ...order.totals, subtotal: 0 } }, [line(100)])
    ).toBe(0);
  });
});
