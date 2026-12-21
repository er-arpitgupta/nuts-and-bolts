/** Product model shared by every storefront (each channel extends it with its own fields). */

export type Availability = "in_stock" | "low_stock" | "out_of_stock";

export type Duration =
  | { kind: "none" }
  | { kind: "lifetime" }
  | { kind: "period"; value: number; unit: "day" | "week" | "month" | "year" };

export type LeadTime = "overnight" | "1-2d" | "3-5d" | "1w" | "2w" | "1m";

export interface ProductReview {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
}

/**
 * Fields every channel shows. Trade adds MOQ, packs and volume tiers; Shop adds compare-at
 * prices, ratings, variants and order limits.
 */
export interface BaseProduct {
  id: number;
  title: string;
  slug: string;
  sku: string;
  brand: string | null;
  description: string;
  /** Category slug, e.g. "kitchen-accessories". */
  category: string;
  /** Base unit price in USD. */
  price: number;
  stock: number;
  availability: Availability;
  thumbnail: string;
  images: string[];
  tags: string[];
  weightKg: number | null;
  dimensionsCm: { width: number; height: number; depth: number } | null;
  warranty: Duration;
  returnWindow: Duration;
  leadTime: LeadTime;
  barcode: string | null;
  createdAt: string;
}

/** Raw DummyJSON product (only the fields the storefronts read). */
export interface RawProduct {
  id: number;
  title?: string;
  description?: string;
  category?: string;
  price?: number;
  discountPercentage?: number;
  rating?: number;
  stock?: number;
  tags?: string[];
  brand?: string;
  sku?: string;
  weight?: number;
  dimensions?: { width: number; height: number; depth: number };
  warrantyInformation?: string;
  shippingInformation?: string;
  availabilityStatus?: string;
  reviews?: Array<{ rating: number; comment: string; date: string; reviewerName: string }>;
  returnPolicy?: string;
  minimumOrderQuantity?: number;
  meta?: { createdAt?: string; barcode?: string };
  images?: string[];
  thumbnail?: string;
}
