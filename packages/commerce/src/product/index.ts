export type {
  Availability,
  BaseProduct,
  Duration,
  LeadTime,
  ProductReview,
  RawProduct,
} from "./types";
export {
  LEAD_TIME_DAYS,
  availabilityFor,
  findBySku,
  findProduct,
  normalizeBase,
  parseDuration,
  parseLeadTime,
  productPath,
  relatedProducts,
} from "./normalize";
export {
  ALL_CATEGORIES,
  CATEGORY_GROUPS,
  categoryPath,
  groupOfCategory,
  groupsFor,
  type CategoryGroup,
} from "./categories";
export {
  AVAILABILITY_FILTERS,
  BASE_SORTERS,
  createCatalogEngine,
  normalizeText,
  searchScore,
  tokenize,
  withinOneEdit,
  type BaseFacets,
  type BaseQuery,
  type CatalogEngine,
  type CatalogFilter,
  type FacetOption,
  type SearchOptions,
  type Sorter,
} from "./engine";
export { createCatalogClient, indexById, type CatalogClient, type CatalogState } from "./catalog";
export { COMPARE_LIMIT, RECENT_LIMIT, useProductActivity } from "./activity-store";
export { ProductImage, StockBadge } from "./ProductParts";
export { ProductCardFrame, ProductCardSkeleton, type ProductCardLayout } from "./ProductCardFrame";
export { ProductRail } from "./ProductRail";
export { CategoryNav } from "./CategoryNav";
export { CHANNEL_CATEGORIES, isSharedCategory, sellsCategory, type Channel } from "./channels";
export { productTransitionName, useCategoryLabel, useProductText } from "./hooks";
