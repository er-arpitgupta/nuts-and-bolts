export type {
  Duration,
  LeadTime,
  ProductReview,
  ProductVariant,
  RetailProduct,
} from "./model/types";
export {
  APPAREL_SIZES,
  COLORS,
  LEAD_TIME_DAYS,
  findProduct,
  findVariant,
  normalizeRetailProduct,
  optionsFor,
  productPath,
  relatedProducts,
  stockFor,
  variantId,
  variantLabel,
} from "./model/normalize";
export {
  AVAILABILITY_FILTERS,
  DISCOUNT_FILTERS,
  EMPTY_QUERY,
  RATING_FILTERS,
  SORT_KEYS,
  activeFilterCount,
  facetCounts,
  filterProducts,
  queryCatalog,
  searchProducts,
  without,
  type CatalogQuery,
  type FacetOption,
  type SortKey,
} from "./model/query";
export { catalogQueryOptions, indexById, shopCatalog, useCatalog } from "./api/catalog";
export { ColorDots, ProductBadges, ProductPrice } from "./ui/ProductParts";
export { useColorLabel, useLivePrice } from "./ui/hooks";
export {
  COMPARE_LIMIT,
  ProductImage,
  categoryPath,
  groupOfCategory,
  useCategoryLabel,
  useProductActivity,
  useProductText,
} from "@nb/commerce/product";
