import type { BaseProduct } from "@nb/commerce/product";

export type { Availability, RawProduct } from "@nb/commerce/product";

export interface PriceTier {
  /** Smallest quantity for this tier (inclusive). */
  minQty: number;
  unitPrice: number;
  discountPercent: number;
}

/**
 * A trade catalogue product: the shared product plus B2B buying rules. Trade buyers decide on
 * specification, price and availability, so there are no consumer ratings, reviews or MSRP.
 */
export interface Product extends BaseProduct {
  /** Minimum order quantity, always a multiple of `packSize`. */
  moq: number;
  /** Units per pack; quantities must be multiples of it. */
  packSize: number;
  tiers: PriceTier[];
}
