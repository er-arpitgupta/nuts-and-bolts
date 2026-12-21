import { describe, expect, it } from "vitest";
import {
  latestOrders,
  percentChange,
  reportPeriods,
  salesByDay,
  salesKpis,
  topProducts,
} from "./report";
import type { Order, OrderLine, OrderStatus, ReturnRequest } from "./types";

const NOW = new Date(2026, 11, 17, 15, 0).getTime();
const DAY = 86_400_000;

const line = (productId: number, unitPrice: number, quantity: number, gift = false): OrderLine => ({
  productId,
  variantId: null,
  title: `Product ${productId}`,
  variantLabel: null,
  sku: `SKU-${productId}`,
  thumbnail: `https://cdn.example/${productId}.webp`,
  category: "beauty",
  unitPrice,
  compareAtPrice: null,
  quantity,
  giftWrap: false,
  gift,
  subscription: null,
  preorderDate: null,
});

let sequence = 0;
const order = (
  daysAgo: number,
  total: number,
  {
    status = "delivered",
    customerId = "cus_1",
    email = "a@example.com",
    lines = [line(1, total, 1)],
  }: {
    status?: OrderStatus;
    customerId?: string | null;
    email?: string;
    lines?: OrderLine[];
  } = {}
): Order => {
  sequence += 1;
  return {
    id: `ord_${sequence}`,
    number: `ORD-${sequence}`,
    customerId,
    email,
    phone: "",
    createdAt: new Date(NOW - daysAgo * DAY).toISOString(),
    status,
    lines,
    totals: {
      subtotal: total,
      discount: 0,
      shipping: 0,
      giftWrap: 0,
      tax: 0,
      giftCards: 0,
      points: 0,
      total,
    },
    currency: "USD",
    shippingAddress: null,
    billingAddress: null,
    fulfilment: { method: "standard", slot: null, storeId: null, estimatedDelivery: null },
    payment: { method: "card", detail: null, instalments: 1, status: "paid" },
    promotions: [],
    giftMessage: "",
    tracking: null,
    pointsEarned: 0,
    pointsRedeemed: 0,
    events: [],
  };
};

describe("sales report", () => {
  const orders = [
    order(0, 100, { lines: [line(1, 50, 2)] }),
    order(1, 50, {
      customerId: null,
      email: "Guest@Example.com",
      lines: [line(2, 25, 2), line(9, 0, 1, true)],
    }),
    order(2, 30, { status: "cancelled" }),
    order(3, 20, { status: "pending_payment" }),
    order(10, 70, { customerId: "cus_2", lines: [line(2, 35, 2)] }),
    order(40, 999),
  ];
  const returns = [
    { orderNumber: orders[0]!.number, status: "requested" },
    { orderNumber: orders[1]!.number, status: "rejected" },
  ] as ReturnRequest[];

  it("computes the KPIs of a period", () => {
    const { current, previous } = reportPeriods(14, NOW);
    expect(current.to - current.from).toBe(14 * DAY);
    expect(previous.to).toBe(current.from);
    expect(salesKpis(orders, returns, current)).toEqual({
      revenue: 220,
      orders: 3,
      averageOrderValue: 73.33,
      units: 7,
      returnRate: 1 / 3,
      customers: 3,
    });
    expect(salesKpis([], [], current)).toEqual({
      revenue: 0,
      orders: 0,
      averageOrderValue: 0,
      units: 0,
      returnRate: 0,
      customers: 0,
    });
  });

  it("compares periods", () => {
    expect(percentChange(120, 100)).toBeCloseTo(0.2);
    expect(percentChange(5, 0)).toBeNull();
  });

  it("totals revenue per day, oldest first", () => {
    const days = salesByDay(orders, 7, NOW);
    expect(days).toHaveLength(7);
    expect(days.at(-1)).toMatchObject({ revenue: 100, orders: 1 });
    expect(days.at(-2)).toMatchObject({ revenue: 50, orders: 1 });
    expect(days.at(-3)).toMatchObject({ revenue: 0, orders: 0 });
    expect(days[0]!.day < days.at(-1)!.day).toBe(true);
  });

  it("ranks products by revenue and skips free gifts", () => {
    const { current } = reportPeriods(30, NOW);
    expect(
      topProducts(orders, current).map((product) => [
        product.productId,
        product.units,
        product.revenue,
      ])
    ).toEqual([
      [2, 4, 120],
      [1, 2, 100],
    ]);
    expect(topProducts(orders, current, 1)).toHaveLength(1);
  });

  it("lists the latest orders", () => {
    expect(latestOrders(orders, 2).map((item) => item.number)).toEqual([
      orders[0]!.number,
      orders[1]!.number,
    ]);
  });
});
