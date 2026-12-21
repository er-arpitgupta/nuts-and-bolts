import { describe, expect, it } from "vitest";
import { normalizeProduct, type RawProduct } from "@/entities/product";
import {
  catalogSchema,
  displayToUsd,
  filterChips,
  matchingGroup,
  moqCounts,
  nullableNumberParam,
  numberChoiceParam,
  priceBounds,
  removeChipPatch,
  sortOptions,
  toCatalogQuery,
  toggleValue,
  usdToDisplay,
  type CatalogUrlState,
} from "./params";

const schema = catalogSchema(24);

function parse(search: string): CatalogUrlState {
  const params = new URLSearchParams(search);
  const state: Record<string, unknown> = {};
  for (const [key, definition] of Object.entries(schema))
    state[key] = definition.parse(params.get(key));
  return state as CatalogUrlState;
}

const product = (raw: Partial<RawProduct> & { id: number }) =>
  normalizeProduct({
    title: `Product ${raw.id}`,
    price: 10,
    stock: 50,
    category: "laptops",
    ...raw,
  });

describe("catalog URL params", () => {
  it("parses nullable numbers and rejects junk", () => {
    const price = nullableNumberParam({ min: 0 });
    expect(price.parse(null)).toBeNull();
    expect(price.parse("")).toBeNull();
    expect(price.parse("abc")).toBeNull();
    expect(price.parse("-5")).toBe(0);
    expect(price.parse("12.5")).toBe(12.5);
    expect(price.serialize(null)).toBeNull();
    expect(price.serialize(0)).toBe("0");

    const moq = nullableNumberParam({ allowed: [5, 10, 25] });
    expect(moq.parse("10")).toBe(10);
    expect(moq.parse("7")).toBeNull();
  });

  it("only accepts listed choices for page size", () => {
    const size = numberChoiceParam([12, 24, 48, 96], 24);
    expect(size.parse("48")).toBe(48);
    expect(size.parse("50")).toBe(24);
    expect(size.parse(null)).toBe(24);
    expect(size.serialize(24)).toBeNull();
    expect(size.serialize(96)).toBe("96");
  });

  it("reads a full query from the URL and ignores retired consumer parameters", () => {
    const state = parse(
      "q=phone&category=laptops,tablets&brand=Apple&availability=in_stock,bogus&minPrice=10&maxPrice=50&rating=3&maxMoq=25&sort=price-asc&page=3&size=48"
    );
    expect(state).toMatchObject({
      q: "phone",
      category: ["laptops", "tablets"],
      brand: ["Apple"],
      minPrice: 10,
      maxPrice: 50,
      maxMoq: 25,
      sort: "price-asc",
      page: 3,
      size: 48,
    });
    expect(state).not.toHaveProperty("rating");
    expect(parse("sort=cheapest&page=0").sort).toBe("relevance");
    expect(parse("sort=rating").sort).toBe("relevance");
    expect(parse("page=0").page).toBe(1);
  });
});

describe("toCatalogQuery", () => {
  const state = parse(
    "q=%20phone%20&category=laptops,laptops&brand=Apple&availability=in_stock,bogus&minPrice=50&maxPrice=10&sort=price-desc"
  );

  it("applies the search term only in search mode", () => {
    expect(toCatalogQuery(state, { mode: "search", canSeePrices: true }).q).toBe("phone");
    expect(toCatalogQuery(state, { mode: "browse", canSeePrices: true }).q).toBe("");
  });

  it("replaces the category filter with the path category on category pages", () => {
    expect(toCatalogQuery(state, { mode: "browse", canSeePrices: true }).categories).toEqual([
      "laptops",
    ]);
    expect(
      toCatalogQuery(state, { mode: "category", pathCategory: "tablets", canSeePrices: true })
        .categories
    ).toEqual(["tablets"]);
  });

  it("drops unknown availability values and swaps an inverted price range", () => {
    const query = toCatalogQuery(state, { mode: "browse", canSeePrices: true });
    expect(query.availability).toEqual(["in_stock"]);
    expect([query.minPrice, query.maxPrice]).toEqual([10, 50]);
    expect(query.sort).toBe("price-desc");
  });

  it("ignores price filters and price sorting for guests", () => {
    const query = toCatalogQuery(state, { mode: "browse", canSeePrices: false });
    expect([query.minPrice, query.maxPrice]).toEqual([null, null]);
    expect(query.sort).toBe("relevance");
    expect(sortOptions(false)).not.toContain("price-asc");
    expect(sortOptions(true)).toContain("price-asc");
  });
});

describe("filter chips", () => {
  const query = toCatalogQuery(parse("category=laptops&brand=Apple,Dell&maxPrice=100&maxMoq=10"), {
    mode: "browse",
    canSeePrices: true,
  });

  it("lists one chip per active filter", () => {
    expect(filterChips(query, "browse")).toEqual([
      { kind: "category", value: "laptops" },
      { kind: "brand", value: "Apple" },
      { kind: "brand", value: "Dell" },
      { kind: "price", min: null, max: 100 },
      { kind: "moq", value: 10 },
    ]);
    expect(filterChips(query, "category").some((chip) => chip.kind === "category")).toBe(false);
  });

  it("builds the URL patch that removes a chip", () => {
    expect(removeChipPatch(query, { kind: "brand", value: "Apple" })).toEqual({ brand: ["Dell"] });
    expect(removeChipPatch(query, { kind: "price", min: null, max: 100 })).toEqual({
      minPrice: null,
      maxPrice: null,
    });
    expect(removeChipPatch(query, { kind: "moq", value: 10 })).toEqual({ maxMoq: null });
  });

  it("toggles list values", () => {
    expect(toggleValue(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleValue(["a", "b"], "a")).toEqual(["b"]);
  });
});

describe("helpers", () => {
  it("recognises one of the storefront's category groups regardless of order", () => {
    expect(matchingGroup(["kitchen-accessories", "furniture", "home-decoration"])?.id).toBe("home");
    expect(matchingGroup(["furniture"])).toBeNull();
    expect(matchingGroup([])).toBeNull();
    // Trade does not sell beauty products, so that group never matches.
    expect(matchingGroup(["fragrances", "beauty", "skin-care"])).toBeNull();
  });

  it("converts price inputs between the display currency and USD", () => {
    expect(usdToDisplay(10, "EUR")).toBe(9.2);
    expect(displayToUsd("9.2", "EUR")).toBe(10);
    expect(displayToUsd("", "USD")).toBeNull();
    expect(displayToUsd("-1", "USD")).toBeNull();
    expect(displayToUsd("abc", "USD")).toBeNull();
  });

  it("counts products per minimum-order choice ignoring the current MOQ filter", () => {
    const products = [
      product({ id: 1, minimumOrderQuantity: 1 }),
      product({ id: 2, minimumOrderQuantity: 8 }),
      product({ id: 3, minimumOrderQuantity: 20 }),
      product({ id: 4, minimumOrderQuantity: 40 }),
    ];
    const query = toCatalogQuery(parse("maxMoq=5"), { mode: "browse", canSeePrices: true });
    expect(moqCounts(products, query)).toEqual({ any: 4, 5: 1, 10: 2, 25: 3 });
  });

  it("bounds the price hints by the other filters, not the price filter itself", () => {
    const products = [
      product({ id: 1, price: 4.5 }),
      product({ id: 2, price: 99.2 }),
      product({ id: 3, price: 2499.99, category: "furniture" }),
    ];
    const query = toCatalogQuery(parse("category=laptops&minPrice=50"), {
      mode: "browse",
      canSeePrices: true,
    });
    expect(priceBounds(products, query)).toEqual({ min: 4, max: 100 });
    expect(priceBounds([], query)).toEqual({ min: 0, max: 0 });
  });
});
