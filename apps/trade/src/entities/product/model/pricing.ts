import { fromCents, toCents } from "@nb/platform/lib/money";
import type { PriceTier, Product } from "./types";

/**
 * B2B pricing rules.
 *  - Quantities are whole packs: a multiple of `packSize`, at least `moq`, at most MAX_LINE_QTY.
 *  - Volume tiers lower the unit price as the line quantity grows (5 / 10 / 15 % off).
 *  - A quoted price (accepted request for quote) replaces the tier price for that line.
 */

export const MAX_LINE_QTY = 9999;
const TIER_DISCOUNTS = [0, 5, 10, 15] as const;

const roundUpTo = (value: number, step: number) => Math.ceil(value / step) * step;

/** Tier thresholds grow with the MOQ: e.g. MOQ 8 → 8, 16, 50, 100; MOQ 1 → 1, 10, 50, 100. */
export function buildTiers(basePrice: number, moq: number, packSize: number): PriceTier[] {
  const thresholds = [
    moq,
    roundUpTo(Math.max(moq * 2, 10), packSize),
    roundUpTo(Math.max(moq * 5, 50), packSize),
    roundUpTo(Math.max(moq * 10, 100), packSize),
  ];
  const tiers: PriceTier[] = [];
  thresholds.forEach((minQty, index) => {
    if (tiers.some((tier) => tier.minQty >= minQty)) return;
    const discountPercent = TIER_DISCOUNTS[index] ?? 0;
    tiers.push({
      minQty,
      discountPercent,
      unitPrice: fromCents(Math.round(toCents(basePrice) * (1 - discountPercent / 100))),
    });
  });
  return tiers;
}

export function tierFor(product: Pick<Product, "tiers" | "price">, quantity: number): PriceTier {
  let match: PriceTier = product.tiers[0] ?? {
    minQty: 1,
    unitPrice: product.price,
    discountPercent: 0,
  };
  for (const tier of product.tiers) if (quantity >= tier.minQty) match = tier;
  return match;
}

export const unitPriceFor = (product: Pick<Product, "tiers" | "price">, quantity: number) =>
  tierFor(product, quantity).unitPrice;

/** The next cheaper tier and how many more units reach it (for "Add 8 more to save 5%"). */
export function nextTier(product: Pick<Product, "tiers">, quantity: number) {
  const tier = product.tiers.find((item) => item.minQty > quantity);
  return tier ? { tier, unitsToGo: tier.minQty - quantity } : null;
}

/**
 * Turns any input into a valid order quantity: rounds up to whole packs, raises to the MOQ and
 * caps at MAX_LINE_QTY. Returns null when the input is not a number.
 */
export function normalizeQuantity(
  product: Pick<Product, "moq" | "packSize">,
  value: unknown
): number | null {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(String(value).trim());
  if (!Number.isFinite(number)) return null;
  const pack = Math.max(product.packSize, 1);
  const max = Math.floor(MAX_LINE_QTY / pack) * pack;
  return Math.min(Math.max(roundUpTo(Math.max(Math.floor(number), 1), pack), product.moq), max);
}

type QuantityIssue = "belowMoq" | "notPackMultiple" | "tooMany" | "invalid";

/** Explains why a typed quantity is not valid as-is (null when it is valid). */
export function quantityIssue(
  product: Pick<Product, "moq" | "packSize">,
  value: unknown
): QuantityIssue | null {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) return "invalid";
  if (number > MAX_LINE_QTY) return "tooMany";
  if (number < product.moq) return "belowMoq";
  if (number % Math.max(product.packSize, 1) !== 0) return "notPackMultiple";
  return null;
}

/** Units that cannot be shipped from stock now. */
export const backorderedUnits = (product: Pick<Product, "stock">, quantity: number) =>
  Math.max(quantity - Math.max(product.stock, 0), 0);
