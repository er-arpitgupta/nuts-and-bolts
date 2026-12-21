import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import {
  MIN_SALE_PERCENT,
  findVariant,
  normalizeRetailProduct,
  optionsFor,
  relatedProducts,
  stockFor,
  variantId,
  variantLabel,
} from "./normalize";
import {
  EMPTY_QUERY,
  facetCounts,
  queryCatalog,
  searchProducts,
  sortProducts,
  type CatalogQuery,
} from "./query";

const raw = (catalog as { products: RawProduct[] }).products.filter((product) =>
  sellsCategory("shop", String(product.category))
);
const products = raw.map(normalizeRetailProduct);
const byId = (id: number) => products.find((product) => product.id === id)!;
const query = (patch: Partial<CatalogQuery>) => ({ ...EMPTY_QUERY, ...patch });

describe("normalizeRetailProduct", () => {
  it("sells the 137 products of the Shop's 22 categories", () => {
    expect(products).toHaveLength(137);
    expect(new Set(products.map((product) => product.category)).size).toBe(22);
  });

  it("marks products down only from a real saving, with the list price as compare-at price", () => {
    const shirt = byId(85); // 34.99, 19.5% off
    expect(shirt.compareAtPrice).toBe(34.99);
    expect(shirt.discountPercent).toBe(20);
    expect(shirt.price).toBe(27.99);
    expect(shirt.badges).toContain("sale");
    const sneakers = byId(90); // 4.2% off: not a sale
    expect(sneakers.discountPercent).toBeLessThan(MIN_SALE_PERCENT);
    expect(sneakers.compareAtPrice).toBeNull();
    expect(sneakers.price).toBe(89.99);
  });

  it("gives apparel colours × sizes, shoes EU sizes and electronics colours only", () => {
    const shirt = byId(85);
    expect(shirt.sizes).toEqual(["XS", "S", "M", "L", "XL"]);
    expect(shirt.variants).toHaveLength(shirt.colors.length * 5);
    expect(shirt.sizeGuide).toBe("apparel");
    expect(byId(90).sizes[0]).toBe("37");
    expect(byId(90).sizeGuide).toBe("shoes");
    const phone = byId(124);
    expect(phone.sizes).toEqual([]);
    expect(phone.variants.every((variant) => variant.size === null)).toBe(true);
    expect(byId(1).variants).toEqual([]);
    expect(optionsFor(85, "mens-shirts").colors).toEqual(shirt.colors);
  });

  it("splits stock over variants without exceeding it", () => {
    const shirt = byId(85);
    const total = shirt.variants.reduce((sum, variant) => sum + variant.stock, 0);
    expect(total).toBeLessThanOrEqual(shirt.stock);
    expect(
      products.some((product) => product.variants.some((variant) => variant.stock === 0))
    ).toBe(true);
  });

  it("flags vehicles as 18+ with one per order and beauty as subscribable", () => {
    const car = products.find((product) => product.category === "vehicle")!;
    expect(car.ageRestricted).toBe(true);
    expect(car.maxPerOrder).toBe(1);
    expect(byId(1).subscribable).toBe(true);
    expect(byId(124).subscribable).toBe(false);
  });

  it("pre-orders sold-out electronics and keeps derived data deterministic", () => {
    const soldOut = normalizeRetailProduct({
      ...raw.find((product) => product.id === 124)!,
      stock: 0,
    });
    expect(soldOut.preorderDate).not.toBeNull();
    expect(soldOut.badges[0]).toBe("preorder");
    expect(normalizeRetailProduct(raw[0]!)).toEqual(products[0]);
    expect(products.some((product) => product.badges.includes("new"))).toBe(true);
    expect(products.some((product) => product.badges.includes("bestseller"))).toBe(true);
  });
});

describe("variants", () => {
  const shirt = byId(85);
  const color = shirt.colors[0]!.id;

  it("finds a variant by colour and size and reports its stock", () => {
    const variant = findVariant(shirt, color, "M")!;
    expect(variant.id).toBe(variantId(85, color, "M"));
    expect(stockFor(shirt, variant.id)).toBe(variant.stock);
    expect(stockFor(shirt, null)).toBe(shirt.stock);
    expect(stockFor(shirt, "missing")).toBe(0);
    expect(findVariant(shirt, color, null)).toBeNull();
  });

  it("labels a variant with the translated colour and the size", () => {
    expect(variantLabel({ color: "navy", size: "M" }, (id) => id.toUpperCase())).toBe("NAVY / M");
    expect(variantLabel({ color: null, size: null }, String)).toBeNull();
    expect(variantLabel(null, String)).toBeNull();
  });

  it("relates products of the same category first", () => {
    const related = relatedProducts(products, shirt, 4);
    expect(related).toHaveLength(4);
    expect(
      related.every(
        (product) => product.category === "mens-shirts" || product.brand === shirt.brand
      )
    ).toBe(true);
    expect(related).not.toContain(shirt);
  });
});

describe("catalogue query", () => {
  it("understands shoppers' words (synonyms) and small typos", () => {
    expect(
      searchProducts(products, "perfume").some((product) => product.category === "fragrances")
    ).toBe(true);
    expect(
      searchProducts(products, "iphome").some((product) => product.title.includes("iPhone"))
    ).toBe(true);
  });

  it("filters by rating, discount, colour and size", () => {
    expect(
      queryCatalog(products, query({ rating: 4 })).every((product) => product.rating >= 4)
    ).toBe(true);
    expect(
      queryCatalog(products, query({ minDiscount: 20 })).every(
        (product) => product.discountPercent >= 20
      )
    ).toBe(true);
    const color = byId(85).colors[0]!.id;
    expect(
      queryCatalog(products, query({ colors: [color] })).every((product) =>
        product.colors.some((option) => option.id === color)
      )
    ).toBe(true);
    const sized = queryCatalog(products, query({ sizes: ["M"] }));
    expect(sized.length).toBeGreaterThan(0);
    expect(
      sized.every((product) =>
        product.variants.some((variant) => variant.size === "M" && variant.stock > 0)
      )
    ).toBe(true);
  });

  it("sorts by popularity, discount and price", () => {
    const popular = sortProducts(products, "popular");
    expect(popular[0]!.popularity).toBeGreaterThanOrEqual(popular[1]!.popularity);
    const discount = sortProducts(products, "discount");
    expect(discount[0]!.discountPercent).toBeGreaterThanOrEqual(discount.at(-1)!.discountPercent);
    const cheap = sortProducts(products, "price-asc");
    expect(cheap[0]!.price).toBeLessThanOrEqual(cheap[1]!.price);
  });

  it("counts consumer facets, each ignoring its own selection", () => {
    const facets = facetCounts(products, query({ sizes: ["M"] }));
    expect(facets.ratings.map((option) => option.value)).toEqual([4, 3]);
    expect(facets.discounts.map((option) => option.value)).toEqual([10, 20, 30]);
    expect(facets.sizes.slice(0, 5).map((option) => option.value)).toEqual([
      "XS",
      "S",
      "M",
      "L",
      "XL",
    ]);
    expect(facets.sizes.map((option) => option.value)).toContain("37");
    expect(facets.colors.length).toBeGreaterThan(0);
    expect(facets.colors[0]!.count).toBeGreaterThanOrEqual(facets.colors.at(-1)!.count);
  });
});
