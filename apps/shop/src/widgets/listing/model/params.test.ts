import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { EMPTY_QUERY, normalizeRetailProduct, type CatalogQuery } from "@/entities/product";
import {
  chipKey,
  displayToUsd,
  filterChips,
  listingSchema,
  nullableNumberParam,
  numberChoiceParam,
  priceBounds,
  removeChipPatch,
  sortOptions,
  toListingQuery,
  toggleValue,
  usdToDisplay,
  visibleItems,
  type ListingState,
} from "./params";
import { breadcrumbNode, itemListNode, jsonLdGraph } from "./seo";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);

const schema = listingSchema({ pageSize: 24, view: "grid", sort: "relevance" });
const parse = (search: string): ListingState => {
  const params = new URLSearchParams(search);
  return Object.fromEntries(
    Object.entries(schema).map(([key, definition]) => [key, definition.parse(params.get(key))])
  ) as ListingState;
};
const query = (patch: Partial<CatalogQuery>): CatalogQuery => ({ ...EMPTY_QUERY, ...patch });

describe("listing URL state", () => {
  it("parses filters, sort, page, page size and view with safe defaults", () => {
    const state = parse(
      "q=shirt&category=tops,tops&brand=Nike&color=navy&size=M,42&rating=4&discount=20&minPrice=50&maxPrice=10&sort=price-asc&page=3&perPage=48&view=list"
    );
    expect(state).toMatchObject({
      q: "shirt",
      category: ["tops", "tops"],
      color: ["navy"],
      size: ["M", "42"],
      rating: 4,
      discount: 20,
      minPrice: 50,
      maxPrice: 10,
      sort: "price-asc",
      page: 3,
      perPage: 48,
      view: "list",
    });
    expect(parse("rating=2&discount=15&perPage=7&sort=nope&view=table&minPrice=abc")).toMatchObject(
      {
        rating: 0,
        discount: 0,
        perPage: 24,
        sort: "relevance",
        view: "grid",
        minPrice: null,
      }
    );
  });

  it("leaves defaults out of the URL", () => {
    expect(schema.rating.serialize(0)).toBeNull();
    expect(schema.rating.serialize(4)).toBe("4");
    expect(schema.perPage.serialize(24)).toBeNull();
    expect(schema.perPage.serialize(48)).toBe("48");
    expect(numberChoiceParam([1, 2], 1).serialize(3)).toBeNull();
    expect(nullableNumberParam({ min: 0 }).parse("-5")).toBe(0);
    expect(nullableNumberParam().serialize(null)).toBeNull();
    expect(nullableNumberParam().serialize(12.5)).toBe("12.5");
    expect(nullableNumberParam().parse(" ")).toBeNull();
  });

  it("turns the state into a catalogue query for each mode", () => {
    const state = parse(
      "q=shirt&category=tops,tops&availability=in_stock,bogus&minPrice=50&maxPrice=10"
    );
    const browse = toListingQuery(state, { mode: "browse" });
    expect(browse.q).toBe("");
    expect(browse.categories).toEqual(["tops"]);
    expect(browse.availability).toEqual(["in_stock"]);
    expect([browse.minPrice, browse.maxPrice]).toEqual([10, 50]);
    expect(toListingQuery(state, { mode: "search" }).q).toBe("shirt");
    expect(toListingQuery(state, { mode: "category", pathCategory: "laptops" }).categories).toEqual(
      ["laptops"]
    );
    expect(toListingQuery(parse(""), { mode: "collection" }).sort).toBe("popular");
    expect(sortOptions("collection")).not.toContain("relevance");
    expect(sortOptions("search")[0]).toBe("relevance");
  });

  it("builds and removes filter chips", () => {
    const active = query({
      categories: ["tops"],
      brands: ["Nike"],
      availability: ["in_stock"],
      minPrice: 10,
      maxPrice: null,
      rating: 4,
      minDiscount: 20,
      colors: ["navy"],
      sizes: ["M"],
    });
    const chips = filterChips(active, "browse");
    expect(chips.map(chipKey)).toEqual([
      "category:tops",
      "brand:Nike",
      "availability:in_stock",
      "price:10-null",
      "rating:4",
      "discount:20",
      "color:navy",
      "size:M",
    ]);
    expect(filterChips(active, "category").map(chipKey)).not.toContain("category:tops");
    expect(chips.map((chip) => removeChipPatch(active, chip))).toEqual([
      { category: [] },
      { brand: [] },
      { availability: [] },
      { minPrice: null, maxPrice: null },
      { rating: 0 },
      { discount: 0 },
      { color: [] },
      { size: [] },
    ]);
    expect(toggleValue(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleValue(["a", "b"], "a")).toEqual(["b"]);
  });

  it("pages or grows the list", () => {
    const items = Array.from({ length: 30 }, (_, index) => index);
    expect(visibleItems(items, 2, 12, "pages")).toEqual(items.slice(12, 24));
    expect(visibleItems(items, 2, 12, "loadMore")).toEqual(items.slice(0, 24));
    expect(visibleItems(items, 3, 12, "pages")).toEqual(items.slice(24));
  });

  it("finds the price range ignoring the price filter and converts currencies", () => {
    const bounds = priceBounds(products, query({ categories: ["tops"], maxPrice: 1 }));
    expect(bounds.min).toBeGreaterThan(0);
    expect(bounds.max).toBeGreaterThanOrEqual(bounds.min);
    expect(priceBounds([], EMPTY_QUERY)).toEqual({ min: 0, max: 0 });
    expect(usdToDisplay(100, "EUR")).toBe(92);
    expect(displayToUsd("92", "EUR")).toBe(100);
    expect(displayToUsd("9,20", "EUR")).toBe(10);
    expect(displayToUsd("", "EUR")).toBeNull();
    expect(displayToUsd("-3", "USD")).toBeNull();
    expect(displayToUsd("abc", "USD")).toBeNull();
  });
});

describe("listing structured data", () => {
  it("describes the products and breadcrumbs", () => {
    const list = itemListNode(products.slice(0, 2), {
      origin: "https://shop.example",
      name: "Deals",
      offset: 24,
    });
    expect(list.itemListElement[0]).toMatchObject({
      position: 25,
      url: `https://shop.example/product/${products[0]!.id}/${products[0]!.slug}`,
    });
    const crumbs = breadcrumbNode(
      [{ name: "Home", path: "/" }, { name: "Deals" }],
      "https://shop.example"
    );
    expect(crumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://shop.example/" },
      { "@type": "ListItem", position: 2, name: "Deals" },
    ]);
    expect(jsonLdGraph(list, crumbs)["@graph"]).toHaveLength(2);
  });
});
