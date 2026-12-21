import { param, type Param, type UrlState } from "@nb/platform/hooks/useUrlState";
import { convertFromUsd, type CurrencyCode } from "@nb/platform/lib/money";
import { PAGE_SIZE_OPTIONS } from "@nb/platform/lib/pagination";
import type { CatalogView } from "@nb/platform/preferences/store";
import {
  AVAILABILITY_FILTERS,
  DISCOUNT_FILTERS,
  RATING_FILTERS,
  SORT_KEYS,
  filterProducts,
  type CatalogQuery,
  type RetailProduct,
  type SortKey,
} from "@/entities/product";

/**
 * URL state of product listings (the catalogue, categories, search and collections) and its
 * translation into a `CatalogQuery` (pure, unit-tested).
 */

/** All products, one category, a search, or a merchandised collection (deals, new, best sellers). */
export type ListingMode = "browse" | "category" | "search" | "collection";

/** Numbered pages, or one growing list ("Load more"); both keep `page` in the URL. */
export type Paging = "pages" | "loadMore";

/** A number or "not set" (null); with `allowed`, any other number counts as not set. */
export function nullableNumberParam({
  min = -Infinity,
  max = Infinity,
}: { min?: number; max?: number } = {}): Param<number | null> {
  return {
    defaultValue: null,
    parse(raw) {
      if (raw === null || raw.trim() === "") return null;
      const value = Number(raw);
      if (!Number.isFinite(value)) return null;
      return Math.min(Math.max(value, min), max);
    },
    serialize: (value) => (value === null || !Number.isFinite(value) ? null : String(value)),
  };
}

/** One of a fixed set of numbers; anything else falls back to the default (left out of the URL). */
export function numberChoiceParam(values: readonly number[], defaultValue: number): Param<number> {
  return {
    defaultValue,
    parse(raw) {
      const value = Number(raw);
      return raw !== null && raw !== "" && values.includes(value) ? value : defaultValue;
    },
    serialize: (value) =>
      value === defaultValue || !values.includes(value) ? null : String(value),
  };
}

const VIEWS = ["grid", "list"] as const satisfies readonly CatalogView[];

export function listingSchema({
  pageSize,
  view,
  sort,
}: {
  pageSize: number;
  view: CatalogView;
  sort: SortKey;
}) {
  return {
    q: param.string(),
    category: param.list(),
    brand: param.list(),
    availability: param.list(),
    minPrice: nullableNumberParam({ min: 0 }),
    maxPrice: nullableNumberParam({ min: 0 }),
    rating: numberChoiceParam([0, ...RATING_FILTERS], 0),
    discount: numberChoiceParam([0, ...DISCOUNT_FILTERS], 0),
    color: param.list(),
    size: param.list(),
    sort: param.enum(SORT_KEYS, sort),
    page: param.number(1, { min: 1 }),
    perPage: numberChoiceParam(PAGE_SIZE_OPTIONS, pageSize),
    view: param.enum(VIEWS, view),
  };
}

type ListingSchema = ReturnType<typeof listingSchema>;
export type ListingState = UrlState<ListingSchema>;

const unique = (values: readonly string[]) => [...new Set(values)];

/**
 * The query the listing runs: `q` only applies to searches and a category page's path category
 * replaces the category filter. An inverted price range is swapped.
 */
export function toListingQuery(
  state: ListingState,
  { mode, pathCategory = null }: { mode: ListingMode; pathCategory?: string | null }
): CatalogQuery {
  let { minPrice, maxPrice } = state;
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice)
    [minPrice, maxPrice] = [maxPrice, minPrice];
  return {
    q: mode === "search" ? state.q.trim() : "",
    categories: mode === "category" && pathCategory ? [pathCategory] : unique(state.category),
    brands: unique(state.brand),
    availability: unique(state.availability).filter((value) =>
      (AVAILABILITY_FILTERS as readonly string[]).includes(value)
    ),
    minPrice,
    maxPrice,
    rating: state.rating,
    minDiscount: state.discount,
    colors: unique(state.color),
    sizes: unique(state.size),
    sort: mode === "collection" && state.sort === "relevance" ? "popular" : state.sort,
  };
}

/** Sort orders offered: "relevance" is "Best match" for searches and "Featured" when browsing. */
export const sortOptions = (mode: ListingMode): SortKey[] =>
  mode === "collection" ? SORT_KEYS.filter((key) => key !== "relevance") : [...SORT_KEYS];

/** Lowest and highest price among products matching every filter except price (input hints). */
export function priceBounds(searched: readonly RetailProduct[], query: CatalogQuery) {
  const prices = filterProducts(searched, { ...query, minPrice: null, maxPrice: null }).map(
    (product) => product.price
  );
  return prices.length
    ? { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) }
    : { min: 0, max: 0 };
}

export type FilterChip =
  | { kind: "category" | "brand" | "availability" | "color" | "size"; value: string }
  | { kind: "price"; min: number | null; max: number | null }
  | { kind: "rating" | "discount"; value: number };

/** Removable chips for the active filters (a category page's own category is not one). */
export function filterChips(query: CatalogQuery, mode: ListingMode): FilterChip[] {
  const chips: FilterChip[] = [];
  if (mode !== "category")
    for (const value of query.categories) chips.push({ kind: "category", value });
  for (const value of query.brands) chips.push({ kind: "brand", value });
  for (const value of query.availability) chips.push({ kind: "availability", value });
  if (query.minPrice !== null || query.maxPrice !== null)
    chips.push({ kind: "price", min: query.minPrice, max: query.maxPrice });
  if (query.rating) chips.push({ kind: "rating", value: query.rating });
  if (query.minDiscount) chips.push({ kind: "discount", value: query.minDiscount });
  for (const value of query.colors) chips.push({ kind: "color", value });
  for (const value of query.sizes) chips.push({ kind: "size", value });
  return chips;
}

export const chipKey = (chip: FilterChip) =>
  chip.kind === "price" ? `price:${chip.min}-${chip.max}` : `${chip.kind}:${chip.value}`;

/** URL patch that removes one chip. */
export function removeChipPatch(query: CatalogQuery, chip: FilterChip): Partial<ListingState> {
  switch (chip.kind) {
    case "category":
      return { category: query.categories.filter((value) => value !== chip.value) };
    case "brand":
      return { brand: query.brands.filter((value) => value !== chip.value) };
    case "availability":
      return { availability: query.availability.filter((value) => value !== chip.value) };
    case "color":
      return { color: query.colors.filter((value) => value !== chip.value) };
    case "size":
      return { size: query.sizes.filter((value) => value !== chip.value) };
    case "price":
      return { minPrice: null, maxPrice: null };
    case "rating":
      return { rating: 0 };
    case "discount":
      return { discount: 0 };
  }
}

export const toggleValue = (values: readonly string[], value: string) =>
  values.includes(value) ? values.filter((item) => item !== value) : [...values, value];

const round2 = (value: number) => Math.round(value * 100) / 100;

/** USD → display currency for the price inputs (rounded to cents). */
export const usdToDisplay = (amountUsd: number, currency: CurrencyCode) =>
  round2(convertFromUsd(amountUsd, currency));

/** Typed price (display currency) → USD for the URL; null when empty or not a valid amount. */
export function displayToUsd(input: string, currency: CurrencyCode): number | null {
  const text = input.trim().replace(",", ".");
  if (!text) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return null;
  return round2(value / convertFromUsd(1, currency));
}

/** Products shown for a page: that page, or every page up to it in "Load more" mode. */
export function visibleItems<P>(
  items: readonly P[],
  page: number,
  perPage: number,
  paging: Paging
) {
  const end = page * perPage;
  return items.slice(paging === "loadMore" ? 0 : end - perPage, end);
}
