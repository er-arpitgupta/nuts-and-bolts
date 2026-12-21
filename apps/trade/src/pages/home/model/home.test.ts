import { describe, expect, it } from "vitest";
import { indexById, normalizeProduct, type RawProduct } from "@/entities/product";
import type { Order } from "@/entities/order";
import type { Quote } from "@/entities/quote";
import {
  bestSavingsPercent,
  frequentlyReordered,
  groupSummaries,
  lastOrderLines,
  maxTierDiscount,
  orderStats,
  popularityScore,
  popularWithTradeBuyers,
  resolveProducts,
  volumeDeals,
  welcomeSummary,
} from "./home";

describe("lastOrderLines", () => {
  it("shows the label, the order number and the date on separate lines", () => {
    expect(lastOrderLines("Last order ORD-1 · Dec 16, 2026", "ORD-1")).toEqual([
      "Last order",
      "ORD-1",
      "Dec 16, 2026",
    ]);
  });

  it("copes with the number after the label, or with the date first", () => {
    expect(lastOrderLines("Dec 16, 2026 · Bestellung ORD-1", "ORD-1")).toEqual([
      "Bestellung",
      "ORD-1",
      "Dec 16, 2026",
    ]);
    expect(lastOrderLines("no separator", "ORD-1")).toEqual(["no separator"]);
  });
});

const product = (raw: Partial<RawProduct> & { id: number }) =>
  normalizeProduct({
    title: `Product ${raw.id}`,
    price: 100,
    stock: 50,
    category: "laptops",
    ...raw,
  });

describe("home rails", () => {
  it("measures savings of the best volume tier against the list price", () => {
    expect(bestSavingsPercent(product({ id: 1 }))).toBe(15);
    expect(bestSavingsPercent(product({ id: 2, price: 0 }))).toBe(0);
  });

  it("picks the biggest volume deals that can ship, best stocked first", () => {
    const products = [
      product({ id: 1, stock: 20 }),
      product({ id: 2, stock: 90 }),
      product({ id: 3, stock: 0 }),
      product({ id: 4, stock: 60 }),
    ];
    expect(volumeDeals(products, 2).map((item) => item.id)).toEqual([2, 4]);
  });

  it("summarises the storefront's category groups with counts and previews", () => {
    const products = [
      product({ id: 1, category: "laptops", stock: 10 }),
      product({ id: 2, category: "tablets", stock: 80 }),
      product({ id: 3, category: "groceries" }),
    ];
    const summaries = groupSummaries(products);
    // Trade sells electronics, home & kitchen, grocery and sports; no fashion or beauty.
    expect(summaries.map((summary) => summary.group.id)).toEqual([
      "electronics",
      "home",
      "grocery",
      "sports",
    ]);
    const electronics = summaries.find((summary) => summary.group.id === "electronics")!;
    expect(electronics.count).toBe(2);
    expect(electronics.previews.map((item) => item.id)).toEqual([2, 1]);
    expect(summaries.find((summary) => summary.group.id === "sports")!.count).toBe(0);
    expect(maxTierDiscount(products)).toBe(15);
    expect(maxTierDiscount([])).toBe(0);
  });

  it("resolves recently viewed ids in order and drops unknown products", () => {
    const products = [product({ id: 1 }), product({ id: 2 })];
    expect(resolveProducts([2, 99, 1], indexById(products)).map((item) => item.id)).toEqual([2, 1]);
  });
});

describe("re-order and popularity rails", () => {
  type Line = [productId: number, quantity: number];
  let sequence = 0;
  const order = (
    companyId: string,
    lines: Line[],
    {
      status = "delivered",
      createdAt = "2026-06-01",
    }: Partial<Pick<Order, "status">> & {
      createdAt?: string;
    } = {}
  ) =>
    ({
      id: `o${++sequence}`,
      companyId,
      status,
      createdAt,
      lines: lines.map(([productId, quantity]) => ({ productId, quantity })),
    }) as Order;
  const catalog = [1, 2, 3, 4, 5].map((id) => product({ id, stock: id * 10 }));
  const byId = indexById(catalog);

  it("counts orders, units and the latest order per product, ignoring orders that never shipped", () => {
    const stats = orderStats([
      order("acme", [
        [1, 5],
        [1, 5],
        [2, 3],
      ]),
      order("acme", [[1, 2]], { createdAt: "2026-07-01" }),
      order("acme", [[3, 40]], { status: "cancelled" }),
      order("acme", [[3, 40]], { status: "rejected" }),
    ]);
    expect(stats.get(1)).toEqual({ orders: 2, units: 12, lastOrderedAt: "2026-07-01" });
    expect(stats.get(2)).toEqual({ orders: 1, units: 3, lastOrderedAt: "2026-06-01" });
    expect(stats.has(3)).toBe(false);
  });

  it("ranks the company's products by order frequency, then units, then recency", () => {
    const orders = [
      order("acme", [
        [2, 5],
        [3, 50],
      ]),
      order("acme", [[2, 5]], { status: "pending_approval" }),
      order("acme", [[4, 50]], { createdAt: "2026-08-01" }),
      order("acme", [[99, 10]]),
      order("globex", [
        [5, 500],
        [5, 500],
      ]),
      order("globex", [[5, 500]]),
    ];
    expect(frequentlyReordered(byId, orders, "acme").map((item) => item.id)).toEqual([2, 4, 3]);
    expect(frequentlyReordered(byId, orders, "acme", 1).map((item) => item.id)).toEqual([2]);
    expect(frequentlyReordered(byId, orders, "initech")).toEqual([]);
  });

  it("falls back to a deterministic popularity ranking across all trade buyers", () => {
    expect(popularityScore({ stock: 40 }, 2)).toBe(240);
    expect(popularityScore({ stock: 500 })).toBe(99);
    const products = [...catalog, product({ id: 6, stock: 0 })];
    const orders = [
      order("acme", [[1, 5]]),
      order("globex", [
        [1, 5],
        [6, 1],
      ]),
      order("acme", [[3, 5]], { status: "cancelled" }),
    ];
    // Product 1 is ordered twice; the rest follow by stock. Sold-out and excluded ids are skipped.
    expect(popularWithTradeBuyers(products, orders).map((item) => item.id)).toEqual([
      1, 5, 4, 3, 2,
    ]);
    expect(
      popularWithTradeBuyers(products, orders, 2, new Set([1])).map((item) => item.id)
    ).toEqual([5, 4]);
    expect(popularWithTradeBuyers(products, [], 3).map((item) => item.id)).toEqual([5, 4, 3]);
  });
});

describe("welcomeSummary", () => {
  const now = new Date("2026-06-01T12:00:00Z").getTime();
  const order = (id: string, userId: string, createdAt: string) =>
    ({ id, number: id, userId, createdAt }) as Order;
  const quote = (userId: string, status: Quote["status"], validUntil: string | null = null) =>
    ({ userId, status, validUntil }) as Quote;

  it("finds the user's latest order and counts open, unexpired quotes", () => {
    const summary = welcomeSummary({
      userId: "u1",
      now,
      orders: [
        order("A", "u1", "2026-01-01"),
        order("B", "u1", "2026-03-01"),
        order("C", "u2", "2026-05-01"),
      ],
      quotes: [
        quote("u1", "requested"),
        quote("u1", "quoted", "2026-07-01"),
        quote("u1", "quoted", "2026-05-01"),
        quote("u1", "accepted"),
        quote("u2", "requested"),
      ],
    });
    expect(summary.lastOrder?.number).toBe("B");
    expect(summary.openQuotes).toBe(2);
  });

  it("handles users without history", () => {
    expect(welcomeSummary({ userId: "u1", now, orders: [], quotes: [] })).toEqual({
      lastOrder: null,
      openQuotes: 0,
    });
  });
});
