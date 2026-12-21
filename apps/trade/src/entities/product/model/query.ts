import {
  AVAILABILITY_FILTERS,
  createCatalogEngine,
  type BaseQuery,
  type CatalogFilter,
} from "@nb/commerce/product";
import { byStock } from "./normalize";
import type { Product } from "./types";

/**
 * Trade catalogue search, filters, sorting and facets on the shared engine, plus B2B filters
 * (maximum MOQ) and sort orders. The PLP keeps a `CatalogQuery` in the URL.
 */

export { AVAILABILITY_FILTERS };

export const SORT_KEYS = [
  "relevance",
  "price-asc",
  "price-desc",
  "newest",
  "name",
  "moq-asc",
] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export interface CatalogQuery extends BaseQuery {
  /** Only products whose MOQ is at most this value (null = any). */
  maxMoq: number | null;
  sort: SortKey;
}

export const EMPTY_QUERY: CatalogQuery = {
  q: "",
  categories: [],
  brands: [],
  availability: [],
  minPrice: null,
  maxPrice: null,
  maxMoq: null,
  sort: "relevance",
};

const moqFilter: CatalogFilter<Product, CatalogQuery> = {
  id: "moq",
  matches: (product, query) => query.maxMoq === null || product.moq <= query.maxMoq,
  activeCount: (query) => (query.maxMoq !== null ? 1 : 0),
};

const engine = createCatalogEngine<Product, CatalogQuery>({
  filters: [moqFilter],
  sorters: { "moq-asc": (a, b) => a.moq - b.moq || a.price - b.price },
  // Equally relevant results: products that can ship now first.
  searchTieBreak: byStock,
});

export const {
  searchProducts,
  filterProducts,

  queryCatalog,
  activeFilterCount,
  facetCounts,
} = engine;
