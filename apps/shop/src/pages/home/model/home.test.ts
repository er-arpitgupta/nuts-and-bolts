import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { CATEGORY_GROUPS, sellsCategory, type RawProduct } from "@nb/commerce/product";
import { indexById, normalizeRetailProduct } from "@/entities/product";
import { categoryTiles, groupPicks, heroSlideOrder, latestOrder, resolveProducts } from "./home";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);

describe("home page", () => {
  it("orders the campaign slides by experiment variant", () => {
    expect(heroSlideOrder("editorial")).toEqual(["editorial", "deals", "tech", "beauty"]);
    expect(heroSlideOrder("deals")[0]).toBe("deals");
  });

  it("summarises category groups with counts and popular in-stock products", () => {
    const apparel = CATEGORY_GROUPS.find((group) => group.id === "apparel")!;
    const picks = groupPicks(products, apparel);
    expect(picks).toHaveLength(3);
    expect(
      picks.every((product) => apparel.categories.includes(product.category) && product.stock > 0)
    ).toBe(true);
    expect(groupPicks(products, null)).toEqual([]);
    const tiles = categoryTiles(products, CATEGORY_GROUPS);
    expect(tiles.reduce((sum, tile) => sum + tile.count, 0)).toBe(products.length);
  });

  it("finds the latest order and resolves product ids", () => {
    expect(latestOrder([])).toBeNull();
    expect(
      latestOrder([
        { createdAt: "2026-01-01", id: "a" },
        { createdAt: "2026-03-01", id: "b" },
      ])?.id
    ).toBe("b");
    const byId = indexById(products);
    expect(resolveProducts([100, 99_999, 85], byId).map((product) => product.id)).toEqual([
      100, 85,
    ]);
    expect(resolveProducts([100, 85, 1], byId, 2)).toHaveLength(2);
  });
});
