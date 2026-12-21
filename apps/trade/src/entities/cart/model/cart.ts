import { addBusinessDays } from "@nb/platform/lib/date";
import { fromCents, toCents } from "@nb/platform/lib/money";
import {
  backorderedUnits,
  MAX_LINE_QTY,
  normalizeQuantity,
  unitPriceFor,
} from "@/entities/product/model/pricing";
import { LEAD_TIME_DAYS } from "@/entities/product/model/normalize";
import type { Product } from "@/entities/product/model/types";

/**
 * Cart rules (pure). A stored line is `{ productId, quantity }`; prices are always read from the
 * catalogue at display time, except lines locked to an accepted quote.
 */

export interface CartLine {
  productId: number;
  quantity: number;
  addedAt: string;
  /** Price agreed in a quote; the quantity is locked while it applies. */
  quote?: { quoteId: string; quoteNumber: string; unitPrice: number } | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
  unitPrice: number;
  /** Tier-1 price × quantity minus the line total. */
  savings: number;
  lineTotal: number;
  backordered: number;
  quote: CartLine["quote"];
}

const TAX_RATE = 0.08;
export const FREE_SHIPPING_THRESHOLD = 500;

export const SHIPPING_METHODS = ["standard", "express", "pickup"] as const;
export type ShippingMethod = (typeof SHIPPING_METHODS)[number];

const SHIPPING_FEES: Record<ShippingMethod, number> = { standard: 25, express: 60, pickup: 0 };
const TRANSIT_DAYS: Record<ShippingMethod, number> = { standard: 4, express: 1, pickup: 1 };

export function addLine(
  lines: readonly CartLine[],
  product: Product,
  quantity: number,
  now = new Date()
): CartLine[] {
  const existing = lines.find((line) => line.productId === product.id);
  if (existing?.quote) return [...lines];
  const total = (existing?.quantity ?? 0) + (Number(quantity) || 0);
  const next = normalizeQuantity(product, total) ?? product.moq;
  if (existing)
    return lines.map((line) =>
      line.productId === product.id ? { ...line, quantity: next } : line
    );
  return [
    ...lines,
    { productId: product.id, quantity: next, addedAt: now.toISOString(), quote: null },
  ];
}

/** Sets a line quantity (normalised to packs/MOQ). Invalid input or a quoted line is unchanged. */
export function setLineQuantity(
  lines: readonly CartLine[],
  product: Product,
  quantity: unknown
): CartLine[] {
  const next = normalizeQuantity(product, quantity);
  if (next === null) return [...lines];
  return lines.map((line) =>
    line.productId === product.id && !line.quote ? { ...line, quantity: next } : line
  );
}

export const removeLine = (lines: readonly CartLine[], productId: number) =>
  lines.filter((line) => line.productId !== productId);

/** Adds several products (re-order, requisition list, quick order). Unknown products are skipped. */
export function mergeLines(
  lines: readonly CartLine[],
  additions: ReadonlyArray<{ productId: number; quantity: number }>,
  byId: ReadonlyMap<number, Product>
): CartLine[] {
  return additions.reduce<CartLine[]>(
    (current, addition) => {
      const product = byId.get(addition.productId);
      return product ? addLine(current, product, addition.quantity) : current;
    },
    [...lines]
  );
}

export const cartUnitCount = (lines: readonly CartLine[]) =>
  lines.reduce((total, line) => total + line.quantity, 0);

export function hydrateCart(
  lines: readonly CartLine[],
  byId: ReadonlyMap<number, Product>
): CartItem[] {
  return lines.flatMap((line) => {
    const product = byId.get(line.productId);
    if (!product) return [];
    const quantity = Math.min(Math.max(line.quantity, 1), MAX_LINE_QTY);
    const unitPrice = line.quote?.unitPrice ?? unitPriceFor(product, quantity);
    const lineTotal = fromCents(toCents(unitPrice) * quantity);
    const savings = Math.max(fromCents(toCents(product.price) * quantity) - lineTotal, 0);
    return [
      {
        product,
        quantity,
        unitPrice,
        lineTotal,
        savings: fromCents(toCents(savings)),
        backordered: backorderedUnits(product, quantity),
        quote: line.quote ?? null,
      },
    ];
  });
}

/** Standard delivery is free from FREE_SHIPPING_THRESHOLD (goods subtotal); other methods never are. */
export const shippingFee = (method: ShippingMethod, subtotal: number) =>
  method === "standard" && subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEES[method];

/**
 * Order totals. Trade prices come from volume tiers and quotes (already in the line totals); there
 * are no promotional discount codes.
 */
export interface CartTotals {
  subtotal: number;
  tierSavings: number;
  shipping: number;
  tax: number;
  total: number;
  units: number;
}

export function computeTotals(
  items: readonly CartItem[],
  {
    shippingMethod = "standard",
    taxExempt = false,
  }: { shippingMethod?: ShippingMethod; taxExempt?: boolean } = {}
): CartTotals {
  const subtotalCents = items.reduce((total, item) => total + toCents(item.lineTotal), 0);
  const shippingCents = items.length
    ? toCents(shippingFee(shippingMethod, fromCents(subtotalCents)))
    : 0;
  const taxCents = taxExempt ? 0 : Math.round(subtotalCents * TAX_RATE);
  return {
    subtotal: fromCents(subtotalCents),
    tierSavings: fromCents(items.reduce((total, item) => total + toCents(item.savings), 0)),
    shipping: fromCents(shippingCents),
    tax: fromCents(taxCents),
    total: fromCents(subtotalCents + shippingCents + taxCents),
    units: items.reduce((total, item) => total + item.quantity, 0),
  };
}

/** Earliest delivery date: slowest line's lead time (backordered lines add 10 days) + transit. */
export function estimateDelivery(
  items: readonly CartItem[],
  method: ShippingMethod,
  now = new Date()
): Date {
  const leadDays = items.reduce(
    (max, item) =>
      Math.max(max, LEAD_TIME_DAYS[item.product.leadTime] + (item.backordered ? 10 : 0)),
    1
  );
  return addBusinessDays(now, Math.min(leadDays, 30) + TRANSIT_DAYS[method]);
}
