import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import type { RawProduct } from "@nb/commerce/product";
import { normalizeRetailProduct } from "@/entities/product/model/normalize";
import { upsellProducts } from "./upsell";

const products = (catalog as { products: RawProduct[] }).products.map(normalizeRetailProduct);
const product = (id: number) => products.find((candidate) => candidate.id === id)!;

describe("cart upsell", () => {
  it("suggests popular in-stock products of the cart's categories first, then best sellers", () => {
    const airpods = product(100);
    const suggestions = upsellProducts(products, [{ product: airpods }], 20);
    expect(suggestions).toHaveLength(20);
    expect(suggestions.some((candidate) => candidate.id === airpods.id)).toBe(false);
    expect(suggestions.every((candidate) => candidate.stock > 0 && !candidate.ageRestricted)).toBe(
      true
    );
    const related = suggestions.filter((candidate) => candidate.category === airpods.category);
    expect(suggestions.slice(0, related.length)).toEqual(related);
    expect(related.length).toBeGreaterThan(5);
    const popularity = related.map((candidate) => candidate.popularity);
    expect(popularity).toEqual([...popularity].sort((a, b) => b - a));
    expect(upsellProducts(products, [], 3)).toHaveLength(3);
  });
});
