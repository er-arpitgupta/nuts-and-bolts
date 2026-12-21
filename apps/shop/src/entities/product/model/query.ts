import {
  AVAILABILITY_FILTERS,
  createCatalogEngine,
  type BaseFacets,
  type BaseQuery,
  type CatalogFilter,
  type FacetOption,
} from "@nb/commerce/product";
import type { RetailProduct } from "./types";

/**
 * Shop catalogue search, filters, sorting and facets on the shared engine, plus consumer facets
 * (rating, discount, colour, size). The PLP keeps a `CatalogQuery` in the URL.
 */

export { AVAILABILITY_FILTERS, type FacetOption };

export const SORT_KEYS = [
  "relevance",
  "popular",
  "newest",
  "price-asc",
  "price-desc",
  "rating",
  "discount",
] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const RATING_FILTERS = [4, 3] as const;
export const DISCOUNT_FILTERS = [10, 20, 30] as const;

export interface CatalogQuery extends BaseQuery {
  /** Minimum average rating (0 = any). */
  rating: number;
  /** Minimum markdown in percent (0 = any). */
  minDiscount: number;
  colors: string[];
  sizes: string[];
  sort: SortKey;
}

export const EMPTY_QUERY: CatalogQuery = {
  q: "",
  categories: [],
  brands: [],
  availability: [],
  minPrice: null,
  maxPrice: null,
  rating: 0,
  minDiscount: 0,
  colors: [],
  sizes: [],
  sort: "relevance",
};

const ratingFilter: CatalogFilter<RetailProduct, CatalogQuery> = {
  id: "rating",
  matches: (product, query) => !query.rating || product.rating >= query.rating,
  activeCount: (query) => (query.rating ? 1 : 0),
};

const discountFilter: CatalogFilter<RetailProduct, CatalogQuery> = {
  id: "discount",
  matches: (product, query) => !query.minDiscount || product.discountPercent >= query.minDiscount,
  activeCount: (query) => (query.minDiscount ? 1 : 0),
};

const colorFilter: CatalogFilter<RetailProduct, CatalogQuery> = {
  id: "colors",
  matches: (product, query) =>
    !query.colors.length || product.colors.some((color) => query.colors.includes(color.id)),
  activeCount: (query) => query.colors.length,
};

const sizeFilter: CatalogFilter<RetailProduct, CatalogQuery> = {
  id: "sizes",
  // A size matches when at least one variant in that size is in stock.
  matches: (product, query) =>
    !query.sizes.length ||
    product.variants.some(
      (variant) => variant.size !== null && query.sizes.includes(variant.size) && variant.stock > 0
    ),
  activeCount: (query) => query.sizes.length,
};

/** Search words customers use that the catalogue words differently. */
const SYNONYMS: Record<string, readonly string[]> = {
  phone: ["smartphone", "smartphones", "iphone"],
  mobile: ["smartphone", "smartphones"],
  notebook: ["laptop", "laptops"],
  sneakers: ["shoes", "trainers"],
  trainers: ["shoes", "sneakers"],
  tee: ["shirt", "top"],
  tshirt: ["shirt", "top"],
  perfume: ["fragrance", "fragrances"],
  scent: ["fragrance", "fragrances"],
  makeup: ["beauty", "mascara", "lipstick"],
  bike: ["motorcycle"],
  car: ["vehicle"],
  shades: ["sunglasses"],
  bag: ["handbag", "bags"],
  sofa: ["couch", "furniture"],
};

const engine = createCatalogEngine<RetailProduct, CatalogQuery>({
  filters: [ratingFilter, discountFilter, colorFilter, sizeFilter],
  sorters: {
    popular: (a, b) => b.popularity - a.popularity,
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    discount: (a, b) => b.discountPercent - a.discountPercent || a.price - b.price,
  },
  search: { synonyms: SYNONYMS, fuzzy: true },
  searchTieBreak: (a, b) => b.popularity - a.popularity,
});

export const {
  searchProducts,
  filterProducts,
  sortProducts,
  queryCatalog,
  activeFilterCount,
  without,
} = engine;

interface Facets extends BaseFacets {
  ratings: Array<{ value: number; count: number }>;
  discounts: Array<{ value: number; count: number }>;
  colors: FacetOption[];
  sizes: FacetOption[];
}

function countBy(products: readonly RetailProduct[], values: (product: RetailProduct) => string[]) {
  const counts = new Map<string, number>();
  for (const product of products)
    for (const value of new Set(values(product))) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

/** Shared facets plus rating, discount, colour and size counts (each ignores its own selection). */
export function facetCounts(searched: readonly RetailProduct[], query: CatalogQuery): Facets {
  const colorCounts = countBy(without(searched, query, "colors"), (product) =>
    product.colors.map((color) => color.id)
  );
  const sizeCounts = countBy(without(searched, query, "sizes"), (product) =>
    product.variants.filter((variant) => variant.size && variant.stock > 0).map((v) => v.size!)
  );
  const toOptions = (counts: Map<string, number>, order: (a: string, b: string) => number) =>
    [...counts].sort(([a], [b]) => order(a, b)).map(([value, count]) => ({ value, count }));
  return {
    ...engine.facetCounts(searched, query),
    ratings: RATING_FILTERS.map((value) => ({
      value,
      count: without(searched, query, "rating").filter((product) => product.rating >= value).length,
    })),
    discounts: DISCOUNT_FILTERS.map((value) => ({
      value,
      count: without(searched, query, "discount").filter(
        (product) => product.discountPercent >= value
      ).length,
    })),
    colors: toOptions(colorCounts, (a, b) => (colorCounts.get(b) ?? 0) - (colorCounts.get(a) ?? 0)),
    sizes: toOptions(sizeCounts, (a, b) => sizeRank(a) - sizeRank(b)),
  };
}

const LETTER_SIZES = ["XS", "S", "M", "L", "XL"];
/** Letter sizes first in their natural order, then numeric sizes ascending. */
const sizeRank = (size: string) =>
  LETTER_SIZES.includes(size) ? LETTER_SIZES.indexOf(size) : 100 + Number(size);
