import type { BaseProduct, ProductReview } from "@nb/commerce/product";

export type { Duration, LeadTime, ProductReview } from "@nb/commerce/product";

/** Merchandising badges (labels: `card.badge.<badge>`). */
export type ProductBadge = "sale" | "new" | "bestseller" | "limited" | "preorder";

/** A colour option; the label is `product.color.<id>`. */
export interface ColorOption {
  id: string;
  hex: string;
}

/** One sellable combination of colour and size, with its own stock and SKU. */
export interface ProductVariant {
  id: string;
  sku: string;
  color: string | null;
  size: string | null;
  stock: number;
}

/**
 * A product as the Shop sells it to consumers. `price` is what the customer pays today;
 * `compareAtPrice` is the previous price when the product is marked down.
 */
export interface RetailProduct extends BaseProduct {
  compareAtPrice: number | null;
  /** Whole-percent markdown (0 when not on sale). */
  discountPercent: number;
  rating: number;
  reviewCount: number;
  reviews: ProductReview[];
  /** Units one customer may buy in one order. */
  maxPerOrder: number;
  colors: ColorOption[];
  /** Size labels in display order ("XS"…"XL" or EU shoe sizes). */
  sizes: string[];
  /** Every colour × size combination (empty when the product has no options). */
  variants: ProductVariant[];
  badges: ProductBadge[];
  /** Deterministic popularity score used for "best sellers" and "trending". */
  popularity: number;
  /** Release date when the product is not out yet and can be pre-ordered. */
  preorderDate: string | null;
  /** Buyers must confirm they are 18 or older (vehicles). */
  ageRestricted: boolean;
  /** Can be bought on a repeat delivery (subscribe & save). */
  subscribable: boolean;
  /** Returns are free within `returnWindow`. */
  freeReturns: boolean;
  /** Size-guide family for apparel and shoes. */
  sizeGuide: "apparel" | "shoes" | null;
}
