import { unitPriceFor, type Promotion } from "@/entities/promotion";
import { stockFor } from "@/entities/product/model/normalize";
import type { ProductVariant, RetailProduct } from "@/entities/product/model/types";

/** Repeat-delivery intervals for subscribe & save (labels: `cart.subscription.<interval>`). */
export const SUBSCRIPTION_INTERVALS = ["2w", "1m", "2m", "3m"] as const;
export type SubscriptionInterval = (typeof SUBSCRIPTION_INTERVALS)[number];
/** Extra discount on every subscribe & save delivery. */
export const SUBSCRIBE_DISCOUNT_PERCENT = 10;

export interface CartLine {
  /** Product + variant + subscription: identical choices share one line. */
  key: string;
  productId: number;
  variantId: string | null;
  quantity: number;
  subscription: SubscriptionInterval | null;
  giftWrap: boolean;
  addedAt: string;
}

export interface AddOptions {
  variantId?: string | null;
  quantity?: number;
  subscription?: SubscriptionInterval | null;
}

export const lineKey = (
  productId: number,
  variantId: string | null,
  subscription: SubscriptionInterval | null
) => [productId, variantId ?? "", subscription ?? ""].join("|");

/** Most units of a choice one order may contain (stock and per-order limit; pre-orders: limit only). */
export function maxQuantityFor(product: RetailProduct, variantId: string | null): number {
  if (product.preorderDate) return product.maxPerOrder;
  return Math.max(Math.min(product.maxPerOrder, stockFor(product, variantId)), 0);
}

const clamp = (quantity: number, max: number) =>
  Math.min(Math.max(Math.floor(Number(quantity) || 0), 0), max);

/** Adds units (merging with an identical line); never exceeds stock or the per-order limit. */
export function addLine(
  lines: readonly CartLine[],
  product: RetailProduct,
  { variantId = null, quantity = 1, subscription = null }: AddOptions = {},
  now: Date = new Date()
): CartLine[] {
  const key = lineKey(product.id, variantId, subscription);
  const max = maxQuantityFor(product, variantId);
  const existing = lines.find((line) => line.key === key);
  const next = clamp((existing?.quantity ?? 0) + quantity, max);
  if (next === 0) return lines.filter((line) => line.key !== key);
  if (existing) return lines.map((line) => (line.key === key ? { ...line, quantity: next } : line));
  return [
    ...lines,
    {
      key,
      productId: product.id,
      variantId,
      quantity: next,
      subscription,
      giftWrap: false,
      addedAt: now.toISOString(),
    },
  ];
}

/** Sets a line's quantity (0 removes it), within stock and the per-order limit. */
export function setLineQuantity(
  lines: readonly CartLine[],
  key: string,
  quantity: unknown,
  product: RetailProduct | null
): CartLine[] {
  const line = lines.find((candidate) => candidate.key === key);
  if (!line) return [...lines];
  const max = product ? maxQuantityFor(product, line.variantId) : Number.MAX_SAFE_INTEGER;
  const next = clamp(Number(quantity), max);
  return next === 0
    ? lines.filter((candidate) => candidate.key !== key)
    : lines.map((candidate) =>
        candidate.key === key ? { ...candidate, quantity: next } : candidate
      );
}

export const removeLine = (lines: readonly CartLine[], key: string) =>
  lines.filter((line) => line.key !== key);

export const cartUnitCount = (lines: readonly CartLine[]) =>
  lines.reduce((sum, line) => sum + line.quantity, 0);

export interface CartItem {
  line: CartLine;
  product: RetailProduct;
  variant: ProductVariant | null;
  /** What one unit costs today: flash sales and the subscribe & save discount included. */
  unitPrice: number;
  /** Price before today's markdowns (strike-through), null when there is none. */
  compareAtPrice: number | null;
  lineTotal: number;
  maxQuantity: number;
  /** False when the choice is sold out (or no longer sold). */
  available: boolean;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Joins the lines with the catalogue and today's prices; lines of unknown products are skipped. */
export function hydrateCart(
  lines: readonly CartLine[],
  byId: ReadonlyMap<number, RetailProduct>,
  promotions: readonly Promotion[],
  now: number
): CartItem[] {
  return lines.flatMap((line) => {
    const product = byId.get(line.productId);
    if (!product) return [];
    const variant = line.variantId
      ? (product.variants.find((candidate) => candidate.id === line.variantId) ?? null)
      : null;
    const flashPrice = unitPriceFor(product, promotions, now);
    const unitPrice = line.subscription
      ? round2(flashPrice * (1 - SUBSCRIBE_DISCOUNT_PERCENT / 100))
      : flashPrice;
    const reference = product.compareAtPrice ?? product.price;
    const maxQuantity = maxQuantityFor(product, line.variantId);
    return [
      {
        line,
        product,
        variant,
        unitPrice,
        compareAtPrice: reference > unitPrice ? reference : null,
        lineTotal: round2(unitPrice * line.quantity),
        maxQuantity,
        available: maxQuantity > 0 && (line.variantId === null || variant !== null),
      },
    ];
  });
}

export const itemsSubtotal = (items: readonly CartItem[]) =>
  round2(items.reduce((sum, item) => sum + item.lineTotal, 0));

/** Saving against compare-at prices and flash sales (the "You save" line). */
export const itemsSavings = (items: readonly CartItem[]) =>
  round2(
    items.reduce(
      (sum, item) =>
        sum +
        (item.compareAtPrice ? (item.compareAtPrice - item.unitPrice) * item.line.quantity : 0),
      0
    )
  );
