export type { Product, Availability, RawProduct } from "./model/types";
export {
  MAX_LINE_QTY,
  buildTiers,
  tierFor,
  unitPriceFor,
  nextTier,
  normalizeQuantity,
  quantityIssue,
  backorderedUnits,
} from "./model/pricing";
export {
  normalizeProduct,
  findProduct,
  findBySku,
  relatedProducts,
  byStock,
  productPath,
} from "./model/normalize";
export {
  SORT_KEYS,
  AVAILABILITY_FILTERS,
  searchProducts,
  filterProducts,
  queryCatalog,
  facetCounts,
  activeFilterCount,
  type SortKey,
  type CatalogQuery,
} from "./model/query";
export { categoryGroups, groupOfCategory, sellableCategories } from "./model/categories";
export { useCatalog, catalogQueryOptions, indexById } from "./api/catalog";
export {
  useProductActivity,
  COMPARE_LIMIT,
  ProductImage,
  StockBadge,
  useCategoryLabel,
  useProductText,
  categoryPath,
  type CategoryGroup,
} from "@nb/commerce/product";
export { ProductPrice, TierTable } from "./ui/ProductParts";
export { tradeCatalog } from "./api/catalog";
