import {
  normalizeBase,
  relatedProducts as relatedBase,
  type RawProduct,
} from "@nb/commerce/product";
import { buildTiers } from "./pricing";
import type { Product } from "./types";

export {
  LEAD_TIME_DAYS,
  findBySku,
  findProduct,
  parseDuration,
  parseLeadTime,
  productPath,
} from "@nb/commerce/product";

/** Units per pack by category; everything else is sold individually. */
const PACK_SIZES: Record<string, number> = {
  groceries: 12,
  "kitchen-accessories": 4,
  "home-decoration": 2,
  "mobile-accessories": 5,
  "sports-accessories": 2,
};

/** A trade product: the shared fields plus MOQ (whole packs), pack size and volume tiers. */
export function normalizeProduct(raw: RawProduct): Product {
  const base = normalizeBase(raw);
  const packSize = PACK_SIZES[base.category] ?? 1;
  const rawMoq = Math.max(Math.floor(Number(raw.minimumOrderQuantity) || 1), 1);
  const moq = Math.ceil(rawMoq / packSize) * packSize;
  return { ...base, moq, packSize, tiers: buildTiers(base.price, moq, packSize) };
}

/** More units in stock first: products that can ship now come before backorders. */
export const byStock = (a: Pick<Product, "stock">, b: Pick<Product, "stock">) => b.stock - a.stock;

/** Products from the same category first, then the same brand; better stocked first. */
export const relatedProducts = (products: readonly Product[], product: Product, limit = 8) =>
  relatedBase(products, product, limit, byStock);
