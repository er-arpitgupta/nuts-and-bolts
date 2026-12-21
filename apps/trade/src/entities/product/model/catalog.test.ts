import { afterEach, describe, expect, it, vi } from "vitest";
import fixture from "@nb/test-utils/fixtures/products.json";
import { CHANNEL_CATEGORIES, sellsCategory } from "@nb/commerce/product";
import { fetchCatalog } from "../api/catalog";
import { categoryGroups, groupOfCategory, sellableCategories } from "./categories";
import {
  byStock,
  findBySku,
  findProduct,
  normalizeProduct,
  parseDuration,
  parseLeadTime,
  relatedProducts,
} from "./normalize";
import { EMPTY_QUERY, activeFilterCount, facetCounts, queryCatalog, searchProducts } from "./query";
import type { RawProduct } from "./types";

const raw = (fixture as { products: RawProduct[] }).products;
/** The products the trade storefront sells (the fixture holds both channels' 194 products). */
const products = raw
  .filter((product) => sellsCategory("trade", product.category ?? ""))
  .map(normalizeProduct);

describe("trade catalogue", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads only the trade channel's 122 products in 9 categories", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(fixture)));
    vi.stubGlobal("fetch", fetchMock);
    const loaded = await fetchCatalog();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(loaded).toHaveLength(122);
    const categories = new Set(loaded.map((product) => product.category));
    expect([...categories].sort()).toEqual([...CHANNEL_CATEGORIES.trade].sort());
    expect(loaded.some((product) => product.category === "beauty")).toBe(false);
  });

  it("navigates the trade categories only", () => {
    expect(sellableCategories()).toHaveLength(9);
    expect(categoryGroups().map((group) => group.id)).toEqual([
      "electronics",
      "home",
      "grocery",
      "sports",
    ]);
    expect(groupOfCategory("kitchen-accessories")?.id).toBe("home");
    expect(groupOfCategory("womens-dresses")).toBeNull();
  });
});

describe("normalizeProduct", () => {
  it("derives B2B fields from the DummyJSON record", () => {
    const whisk = products.find((product) => product.id === 50)!;
    expect(whisk).toMatchObject({
      slug: "black-whisk",
      sku: "KIT-BRD-BLA-050",
      category: "kitchen-accessories",
      packSize: 4,
      moq: 40,
      availability: "in_stock",
    });
    expect(whisk.tiers[0]).toMatchObject({ minQty: 40, unitPrice: 9.99 });
  });

  it("keeps consumer-only fields out of the trade product", () => {
    const product = normalizeProduct({ id: 3, rating: 4.8, discountPercentage: 20, reviews: [] });
    expect(product).not.toHaveProperty("rating");
    expect(product).not.toHaveProperty("reviews");
    expect(product).not.toHaveProperty("reviewCount");
    expect(product).not.toHaveProperty("msrp");
  });

  it("makes every MOQ a whole number of packs", () => {
    for (const product of products) expect(product.moq % product.packSize).toBe(0);
  });

  it("parses warranty, return and shipping texts", () => {
    expect(parseDuration("3 months warranty")).toEqual({ kind: "period", value: 3, unit: "month" });
    expect(parseDuration("Lifetime warranty")).toEqual({ kind: "lifetime" });
    expect(parseDuration("No return policy")).toEqual({ kind: "none" });
    expect(parseLeadTime("Ships overnight")).toBe("overnight");
    expect(parseLeadTime("Ships in 2 weeks")).toBe("2w");
  });

  it("is tolerant of missing fields", () => {
    const product = normalizeProduct({ id: 7 });
    expect(product).toMatchObject({
      id: 7,
      sku: "SKU-00007",
      category: "other",
      moq: 1,
      availability: "out_of_stock",
    });
  });
});

describe("lookups", () => {
  it("finds products by id, slug and SKU", () => {
    expect(findProduct(products, "50")?.id).toBe(50);
    expect(findProduct(products, "black-whisk")?.id).toBe(50);
    expect(findBySku(products, "kit-brd-bla-050")?.id).toBe(50);
    expect(findProduct(products, "nope")).toBeNull();
    // Shop-only products are not part of the trade catalogue.
    expect(findProduct(products, "1")).toBeNull();
  });

  it("relates products by category first, better stocked first, never the product itself", () => {
    const base = products.find((product) => product.id === 100)!;
    const related = relatedProducts(products, base, 4);
    expect(related).toHaveLength(4);
    expect(related.every((product) => product.id !== base.id)).toBe(true);
    expect(related.every((product) => product.category === base.category)).toBe(true);
    expect(related.map((product) => product.stock)).toEqual(
      [...related].sort(byStock).map((product) => product.stock)
    );
  });
});

describe("catalog query", () => {
  it("ranks an exact SKU match first", () => {
    expect(searchProducts(products, "MOB-APP-APP-100")[0]?.id).toBe(100);
  });

  it("requires every search term to match", () => {
    const results = searchProducts(products, "apple airpods");
    expect(results.length).toBeGreaterThan(0);
    expect(
      results.every((product) => /airpods/i.test(`${product.title} ${product.description}`))
    ).toBe(true);
  });

  it("filters by category, brand, price and minimum order, then sorts", () => {
    const query = {
      ...EMPTY_QUERY,
      categories: ["smartphones"],
      minPrice: 100,
      maxPrice: 1000,
      maxMoq: 3,
      sort: "price-asc" as const,
    };
    const results = queryCatalog(products, query);
    expect(results.length).toBeGreaterThan(0);
    expect(
      results.every(
        (product) =>
          product.category === "smartphones" &&
          product.price >= 100 &&
          product.price <= 1000 &&
          product.moq <= 3
      )
    ).toBe(true);
    expect(results.map((product) => product.price)).toEqual(
      [...results.map((product) => product.price)].sort((a, b) => a - b)
    );
    expect(activeFilterCount(query)).toBe(3);
  });

  it("sorts by the lowest minimum order", () => {
    const results = queryCatalog(products, { ...EMPTY_QUERY, sort: "moq-asc" });
    expect(results.map((product) => product.moq)).toEqual(
      [...results.map((product) => product.moq)].sort((a, b) => a - b)
    );
  });

  it("computes disjunctive facets: a facet ignores its own selection", () => {
    const facets = facetCounts(products, { ...EMPTY_QUERY, categories: ["laptops"] });
    expect(facets.categories.length).toBeGreaterThan(1);
    expect(facets.categories.map((option) => option.value)).not.toContain("beauty");
    const brands = facets.brands.map((option) => option.value);
    expect(brands).toContain("Apple");
    expect(facets.priceRange.max).toBeGreaterThanOrEqual(facets.priceRange.min);
  });
});
