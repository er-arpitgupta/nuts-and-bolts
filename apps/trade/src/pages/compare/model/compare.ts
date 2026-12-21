import type { Product } from "@/entities/product";

/** Comparison helpers (pure, unit-tested). */

/** True when at least two values differ (deep comparison of plain values). */
export function valuesDiffer(values: readonly unknown[]): boolean {
  if (values.length < 2) return false;
  const first = JSON.stringify(values[0]);
  return values.some((value) => JSON.stringify(value) !== first);
}

/** The best volume discount and the quantity that unlocks it (null when there is no tier discount). */
export function bestTier(product: Pick<Product, "tiers">) {
  const top = product.tiers.at(-1);
  return top && top.discountPercent > 0
    ? { percent: top.discountPercent, minQty: top.minQty }
    : null;
}
