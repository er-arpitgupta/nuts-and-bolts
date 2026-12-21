import { describe, expect, it } from "vitest";
import { buildTiers, type Product } from "@/entities/product";
import type { RequisitionList } from "@/entities/list";
import { inScope, listCsvRows, summarizeList } from "./lists";

const product = (id: number, price: number, moq = 1, pack = 1) =>
  ({
    id,
    sku: `SKU-${id}`,
    title: `Product ${id}`,
    price,
    moq,
    packSize: pack,
    tiers: buildTiers(price, moq, pack),
  }) as Product;

const list = (items: Array<[number, number]>, userId = "u1"): RequisitionList => ({
  id: "l1",
  userId,
  companyId: "c1",
  ownerName: "Owner",
  name: "List",
  description: "",
  shared: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  items: items.map(([productId, quantity]) => ({
    productId,
    quantity,
    note: productId === 1 ? "=SUM(A1)" : "",
  })),
});

describe("summarizeList", () => {
  const byId = new Map([
    [1, product(1, 10)],
    [2, product(2, 2, 10, 10)],
  ]);

  it("estimates the value with volume tier prices and counts unknown products", () => {
    // Product 1: 12 units reach the 10+ tier (5% off) → 9.50 × 12 = 114.00.
    // Product 2 (MOQ 10): 30 units reach the 20+ tier (5% off) → 1.90 × 30 = 57.00.
    const summary = summarizeList(
      list([
        [1, 12],
        [2, 30],
        [99, 4],
      ]),
      byId
    );
    expect(summary).toMatchObject({ lines: 3, units: 46, total: 171, missing: 1 });
  });

  it("is zero for an empty list", () => {
    expect(summarizeList(list([]), byId)).toMatchObject({
      lines: 0,
      units: 0,
      total: 0,
      missing: 0,
    });
  });
});

describe("inScope", () => {
  it("separates own lists from lists shared by colleagues", () => {
    expect(inScope(list([], "u1"), "u1", "mine")).toBe(true);
    expect(inScope(list([], "u2"), "u1", "mine")).toBe(false);
    expect(inScope(list([], "u2"), "u1", "team")).toBe(true);
    expect(inScope(list([], "u1"), "u1", "")).toBe(true);
  });
});

describe("listCsvRows", () => {
  it("writes a header and one row per item with unit and line prices", () => {
    const rows = listCsvRows(
      list([
        [1, 12],
        [99, 2],
      ]),
      new Map([[1, product(1, 10)]]),
      {
        sku: "SKU",
        product: "Product",
        quantity: "Qty",
        unitPrice: "Unit",
        lineTotal: "Total",
        note: "Note",
      }
    );
    expect(rows).toEqual([
      ["SKU", "Product", "Qty", "Unit", "Total", "Note"],
      ["SKU-1", "Product 1", "12", "9.50", "114.00", "=SUM(A1)"],
      ["99", "", "2", "", "", ""],
    ]);
  });
});
