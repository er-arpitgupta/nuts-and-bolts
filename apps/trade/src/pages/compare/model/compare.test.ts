import { describe, expect, it } from "vitest";
import { normalizeProduct } from "@/entities/product";
import { bestTier, valuesDiffer } from "./compare";

describe("valuesDiffer", () => {
  it("compares primitive and structured values", () => {
    expect(valuesDiffer([1, 1, 1])).toBe(false);
    expect(valuesDiffer([1, 2])).toBe(true);
    expect(
      valuesDiffer([
        { kind: "period", value: 1 },
        { kind: "period", value: 1 },
      ])
    ).toBe(false);
    expect(valuesDiffer([{ kind: "period", value: 1 }, { kind: "none" }])).toBe(true);
    expect(valuesDiffer([null, null])).toBe(false);
  });

  it("never flags a single product", () => {
    expect(valuesDiffer([5])).toBe(false);
    expect(valuesDiffer([])).toBe(false);
  });
});

describe("bestTier", () => {
  it("returns the top volume discount and its quantity", () => {
    const product = normalizeProduct({
      id: 1,
      title: "Box",
      price: 10,
      minimumOrderQuantity: 1,
      category: "laptops",
    });
    expect(bestTier(product)).toEqual({ percent: 15, minQty: 100 });
    expect(bestTier({ tiers: [{ minQty: 1, unitPrice: 10, discountPercent: 0 }] })).toBeNull();
  });
});
