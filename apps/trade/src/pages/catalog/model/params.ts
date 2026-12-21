import { param, type Param, type UrlState } from "@nb/platform/hooks/useUrlState";
import { CURRENCIES, type CurrencyCode } from "@nb/platform/lib/money";
import { PAGE_SIZE_OPTIONS } from "@nb/platform/lib/pagination";
import {
  AVAILABILITY_FILTERS,
  SORT_KEYS,
  categoryGroups,
  filterProducts,
  type CatalogQuery,
  type CategoryGroup,
  type Product,
  type SortKey,
} from "@/entities/product";

/**
 * URL state of the product listing (`/products`, `/category/:category`, `/search?q=`) and its
 * translation into a `CatalogQuery` (pure, unit-tested).
 */

export type CatalogMode = "browse" | "category" | "search";

/** "Minimum order" filter choices (units). */
export const MOQ_OPTIONS = [5, 10, 25] as const;

const PRICE_SORTS: readonly SortKey[] = ["price-asc", "price-desc"];

/** A number or "not set" (null); with `allowed`, any other number counts as not set. */
export function nullableNumberParam({
  min = -Infinity,
  max = Infinity,
  allowed,
}: { min?: number; max?: number; allowed?: readonly number[] } = {}): Param<number | null> {
  return {
    defaultValue: null,
    parse(raw) {
      if (raw === null || raw.trim() === "") return null;
      const value = Number(raw);
      if (!Number.isFinite(value)) return null;
      if (allowed) return allowed.includes(value) ? value : null;
      return Math.min(Math.max(value, min), max);
    },
    serialize: (value) => (value === null || !Number.isFinite(value) ? null : String(value)),
  };
}

/** One of a fixed set of numbers (e.g. page sizes); anything else falls back to the default. */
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

export function catalogSchema(defaultPageSize: number) {
  return {
    q: param.string(),
    category: param.list(),
    brand: param.list(),
    availability: param.list(),
    minPrice: nullableNumberParam({ min: 0 }),
    maxPrice: nullableNumberParam({ min: 0 }),
    maxMoq: nullableNumberParam({ allowed: MOQ_OPTIONS }),
    sort: param.enum(SORT_KEYS, "relevance"),
    page: param.number(1, { min: 1 }),
    size: numberChoiceParam(PAGE_SIZE_OPTIONS, defaultPageSize),
  };
}

type CatalogSchema = ReturnType<typeof catalogSchema>;
export type CatalogUrlState = UrlState<CatalogSchema>;

const unique = (values: readonly string[]) => [...new Set(values)];

/**
 * The query the listing runs. `q` only applies in search mode and the path category replaces the
 * category filter on category pages. Guests cannot see prices, so price filters and price sorting
 * are ignored for them.
 */
export function toCatalogQuery(
  state: CatalogUrlState,
  {
    mode,
    pathCategory = null,
    canSeePrices,
  }: { mode: CatalogMode; pathCategory?: string | null; canSeePrices: boolean }
): CatalogQuery {
  let minPrice = canSeePrices ? state.minPrice : null;
  let maxPrice = canSeePrices ? state.maxPrice : null;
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
    maxMoq: state.maxMoq,
    sort: !canSeePrices && PRICE_SORTS.includes(state.sort) ? "relevance" : state.sort,
  };
}

/** Sort options offered in the toolbar (no price sorting for guests). */
export const sortOptions = (canSeePrices: boolean): SortKey[] =>
  SORT_KEYS.filter((key) => canSeePrices || !PRICE_SORTS.includes(key));

/** Products per "minimum order" choice, ignoring the current MOQ filter (disjunctive). */
export function moqCounts(searched: readonly Product[], query: CatalogQuery) {
  const base = filterProducts(searched, { ...query, maxMoq: null });
  return {
    any: base.length,
    ...Object.fromEntries(
      MOQ_OPTIONS.map((limit) => [limit, base.filter((product) => product.moq <= limit).length])
    ),
  } as { any: number } & Record<(typeof MOQ_OPTIONS)[number], number>;
}

/** Lowest and highest unit price among products matching every filter except price (input hints). */
export function priceBounds(searched: readonly Product[], query: CatalogQuery) {
  const prices = filterProducts(searched, { ...query, minPrice: null, maxPrice: null }).map(
    (product) => product.price
  );
  return prices.length
    ? { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) }
    : { min: 0, max: 0 };
}

export type FilterChip =
  | { kind: "category" | "brand" | "availability"; value: string }
  | { kind: "price"; min: number | null; max: number | null }
  | { kind: "moq"; value: number };

/** Removable chips for the active filters (the path category of a category page is not one). */
export function filterChips(query: CatalogQuery, mode: CatalogMode): FilterChip[] {
  const chips: FilterChip[] = [];
  if (mode !== "category")
    for (const value of query.categories) chips.push({ kind: "category", value });
  for (const value of query.brands) chips.push({ kind: "brand", value });
  for (const value of query.availability) chips.push({ kind: "availability", value });
  if (query.minPrice !== null || query.maxPrice !== null)
    chips.push({ kind: "price", min: query.minPrice, max: query.maxPrice });
  if (query.maxMoq !== null) chips.push({ kind: "moq", value: query.maxMoq });
  return chips;
}

export const chipKey = (chip: FilterChip) =>
  chip.kind === "price" ? `price:${chip.min}-${chip.max}` : `${chip.kind}:${chip.value}`;

/** URL patch that removes one chip. */
export function removeChipPatch(query: CatalogQuery, chip: FilterChip): Partial<CatalogUrlState> {
  switch (chip.kind) {
    case "category":
      return { category: query.categories.filter((value) => value !== chip.value) };
    case "brand":
      return { brand: query.brands.filter((value) => value !== chip.value) };
    case "availability":
      return { availability: query.availability.filter((value) => value !== chip.value) };
    case "price":
      return { minPrice: null, maxPrice: null };
    case "moq":
      return { maxMoq: null };
  }
}

export const toggleValue = (values: readonly string[], value: string) =>
  values.includes(value) ? values.filter((item) => item !== value) : [...values, value];

/**
 * The category group whose categories are exactly the selection (header links use these). Only
 * the storefront's own groups count.
 */
export function matchingGroup(
  categories: readonly string[],
  groups: readonly CategoryGroup[] = categoryGroups()
) {
  if (!categories.length) return null;
  const selected = new Set(categories);
  return (
    groups.find(
      (group) =>
        group.categories.length === selected.size &&
        group.categories.every((slug) => selected.has(slug))
    ) ?? null
  );
}

const rateOf = (currency: CurrencyCode) =>
  CURRENCIES.find((item) => item.code === currency)?.rate ?? 1;

/** USD → display currency for the price inputs (rounded to cents). */
export const usdToDisplay = (amountUsd: number, currency: CurrencyCode) =>
  Math.round(amountUsd * rateOf(currency) * 100) / 100;

/** Typed price (display currency) → USD for the URL; null when empty or not a valid amount. */
export function displayToUsd(input: string, currency: CurrencyCode): number | null {
  const text = input.trim();
  if (!text) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round((value / rateOf(currency)) * 100) / 100;
}
