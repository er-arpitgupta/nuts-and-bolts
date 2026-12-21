import type { BaseProduct } from "./types";

/**
 * Catalogue search, filters, sorting and facet counts (pure, unit-tested), shared by every
 * channel. A channel creates its engine with `createCatalogEngine`, adding its own filters (MOQ in
 * Trade; rating, size, colour and discount in Shop) and sort orders.
 */

/** URL-backed listing state every channel has; channels extend it with their own filters. */
export interface BaseQuery {
  q: string;
  categories: string[];
  brands: string[];
  availability: string[];
  minPrice: number | null;
  maxPrice: number | null;
  sort: string;
}

export const AVAILABILITY_FILTERS = ["in_stock", "low_stock", "out_of_stock"] as const;

/** A channel-specific filter. `id` names its facet (its own selection is ignored when counting). */
export interface CatalogFilter<P, Q> {
  id: string;
  matches(product: P, query: Q): boolean;
  /** Active filter chips this filter contributes (0 when inactive). */
  activeCount(query: Q): number;
}

export type Sorter<P> = (a: P, b: P) => number;

/** Sort orders every channel offers ("relevance" keeps the search ranking). */
export const BASE_SORTERS = {
  "price-asc": (a: BaseProduct, b: BaseProduct) => a.price - b.price,
  "price-desc": (a: BaseProduct, b: BaseProduct) => b.price - a.price,
  newest: (a: BaseProduct, b: BaseProduct) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id,
  name: (a: BaseProduct, b: BaseProduct) => a.title.localeCompare(b.title),
} satisfies Record<string, Sorter<BaseProduct>>;

export interface SearchOptions {
  /** Words that also match a search term, e.g. { couch: ["sofa"] } (lower case). */
  synonyms?: Readonly<Record<string, readonly string[]>>;
  /** Tolerate one typo in terms of five letters or more ("headphnes" finds "headphones"). */
  fuzzy?: boolean;
}

export interface FacetOption {
  value: string;
  count: number;
}

export interface BaseFacets {
  categories: FacetOption[];
  brands: FacetOption[];
  availability: FacetOption[];
  priceRange: { min: number; max: number };
}

export const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");

export const tokenize = (query: string) =>
  normalizeText(String(query ?? ""))
    .trim()
    .split(/\s+/)
    .filter(Boolean);

/** True when `a` and `b` differ by at most one inserted, deleted or substituted letter. */
export function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

interface SearchFields {
  title: string;
  sku: string;
  brand: string;
  rest: string;
  words: string[];
}

function fieldsOf(product: BaseProduct): SearchFields {
  const title = normalizeText(product.title);
  const brand = normalizeText(product.brand ?? "");
  const rest = normalizeText(
    `${product.category.replace(/-/g, " ")} ${product.tags.join(" ")} ${product.description}`
  );
  return {
    title,
    sku: product.sku.toLowerCase(),
    brand,
    rest,
    words: `${title} ${brand} ${rest}`.split(/[^a-z0-9]+/).filter((word) => word.length >= 4),
  };
}

function exactScore(fields: SearchFields, term: string): number {
  if (fields.sku === term) return 20;
  if (fields.sku.includes(term)) return 6;
  if (fields.title.startsWith(term)) return 5;
  if (fields.title.includes(term)) return 4;
  if (fields.brand.includes(term)) return 3;
  if (fields.rest.includes(term)) return 1;
  return 0;
}

/**
 * Relevance score: every term must match somewhere (title, brand, SKU, category, tags or
 * description), directly, through a synonym or (with `fuzzy`) with one typo. Title and SKU
 * matches weigh more, and an exact SKU match ranks first.
 */
export function searchScore(
  product: BaseProduct,
  terms: readonly string[],
  options: SearchOptions = {}
): number {
  if (!terms.length) return 1;
  const fields = fieldsOf(product);
  let score = 0;
  for (const term of terms) {
    let best = 0;
    for (const candidate of [term, ...(options.synonyms?.[term] ?? [])]) {
      best = Math.max(best, exactScore(fields, candidate));
    }
    if (!best && options.fuzzy && term.length >= 5) {
      if (fields.words.some((word) => withinOneEdit(word, term))) best = 1;
    }
    if (!best) return 0;
    score += best;
  }
  return score;
}

const countBy = <P>(products: readonly P[], key: (product: P) => string | null): FacetOption[] => {
  const counts = new Map<string, number>();
  for (const product of products) {
    const value = key(product);
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
};

type BaseFacet = "categories" | "brands" | "availability" | "price";

export function createCatalogEngine<P extends BaseProduct, Q extends BaseQuery>({
  filters = [],
  sorters = {},
  search: searchOptions = {},
  searchTieBreak = () => 0,
}: {
  filters?: ReadonlyArray<CatalogFilter<P, Q>>;
  /** Extra and overriding sort orders by key (BASE_SORTERS are always available). */
  sorters?: Readonly<Record<string, Sorter<P>>>;
  search?: SearchOptions;
  /** Orders equally relevant search results (e.g. by rating). */
  searchTieBreak?: Sorter<P>;
}) {
  const allSorters: Record<string, Sorter<P>> = { ...BASE_SORTERS, ...sorters };

  function searchProducts(products: readonly P[], query: string): P[] {
    const terms = tokenize(query);
    if (!terms.length) return [...products];
    return products
      .map((product) => ({ product, score: searchScore(product, terms, searchOptions) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || searchTieBreak(a.product, b.product))
      .map((entry) => entry.product);
  }

  /** Applies every filter except `skip` (used for disjunctive facet counts). */
  function matches(product: P, query: Q, skip?: string): boolean {
    if (
      skip !== "categories" &&
      query.categories.length &&
      !query.categories.includes(product.category)
    )
      return false;
    if (skip !== "brands" && query.brands.length && !query.brands.includes(product.brand ?? ""))
      return false;
    if (
      skip !== "availability" &&
      query.availability.length &&
      !query.availability.includes(product.availability)
    )
      return false;
    if (skip !== "price") {
      if (query.minPrice !== null && product.price < query.minPrice) return false;
      if (query.maxPrice !== null && product.price > query.maxPrice) return false;
    }
    return filters.every((filter) => skip === filter.id || filter.matches(product, query));
  }

  const filterProducts = (products: readonly P[], query: Q) =>
    products.filter((product) => matches(product, query));

  const sortProducts = (products: readonly P[], sort: string): P[] => {
    const sorter = allSorters[sort];
    return sorter ? [...products].sort(sorter) : [...products];
  };

  /** Products matching every filter except `facet`, for counting that facet's options. */
  const without = (searched: readonly P[], query: Q, facet: BaseFacet | string) =>
    searched.filter((product) => matches(product, query, facet));

  return {
    searchProducts,
    filterProducts,
    sortProducts,
    without,
    /** Search → filter → sort. */
    queryCatalog: (products: readonly P[], query: Q) =>
      sortProducts(filterProducts(searchProducts(products, query.q), query), query.sort),
    /**
     * Facet counts on the searched list. Each facet ignores its own selection (disjunctive
     * faceting), so choosing "Apple" still shows how many products other brands have.
     */
    facetCounts(searched: readonly P[], query: Q): BaseFacets {
      const prices = searched.map((product) => product.price);
      return {
        categories: countBy(without(searched, query, "categories"), (product) => product.category),
        brands: countBy(without(searched, query, "brands"), (product) => product.brand),
        availability: AVAILABILITY_FILTERS.map((value) => ({
          value,
          count: without(searched, query, "availability").filter(
            (product) => product.availability === value
          ).length,
        })),
        priceRange: {
          min: prices.length ? Math.floor(Math.min(...prices)) : 0,
          max: prices.length ? Math.ceil(Math.max(...prices)) : 0,
        },
      };
    },
    activeFilterCount: (query: Q) =>
      query.categories.length +
      query.brands.length +
      query.availability.length +
      (query.minPrice !== null || query.maxPrice !== null ? 1 : 0) +
      filters.reduce((total, filter) => total + filter.activeCount(query), 0),
  };
}

export type CatalogEngine<P extends BaseProduct, Q extends BaseQuery> = ReturnType<
  typeof createCatalogEngine<P, Q>
>;
