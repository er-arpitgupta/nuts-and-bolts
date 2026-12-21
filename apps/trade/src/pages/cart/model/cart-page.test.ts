import { describe, expect, it } from "vitest";
import type { CartLine } from "@/entities/cart";
import { missingForFreeShipping, restoreLine } from "./cart-page";

const line = (productId: number, quantity = 1): CartLine => ({
  productId,
  quantity,
  addedAt: "2026-12-01T00:00:00.000Z",
  quote: null,
});

describe("restoreLine", () => {
  it("puts the line back at its previous position", () => {
    expect(restoreLine([line(1), line(3)], line(2), 1).map((item) => item.productId)).toEqual([
      1, 2, 3,
    ]);
    expect(restoreLine([line(1)], line(2), 5).map((item) => item.productId)).toEqual([1, 2]);
    expect(restoreLine([], line(2), 0)).toEqual([line(2)]);
  });

  it("keeps the current line when the product was added again", () => {
    expect(restoreLine([line(2, 5)], line(2, 1), 0)).toEqual([line(2, 5)]);
  });
});

describe("missingForFreeShipping", () => {
  it("counts what the goods subtotal still needs, rounded to the cent", () => {
    expect(missingForFreeShipping(500, 450.1)).toBe(49.9);
    expect(missingForFreeShipping(500, 499.99)).toBe(0.01);
    expect(missingForFreeShipping(500, 600)).toBe(0);
  });
});
