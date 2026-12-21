import { fromCents, toCents } from "@nb/platform/lib/money";
import type { FulfilmentMethod, OrderTotals } from "@/entities/order/model/types";
import { shippingCost, shippingMethodOf } from "./shipping";

/**
 * Order totals (pure, computed in integer cents).
 *
 * - Sales tax is 8.25% of the merchandise after promotion discounts. Delivery, gift wrap and the
 *   cash-on-delivery fee are not taxed (the seeded orders follow the same rule: no discounts, tax
 *   on the subtotal).
 * - Loyalty points and gift cards are tenders: they pay part of the order after tax. Points come
 *   first (100 points = $1, at most half of the order), then gift cards in the order entered;
 *   `total` is what is left for the payment method.
 * - `OrderTotals` has no field for fees, so the cash-on-delivery fee is charged with delivery:
 *   `shipping` includes it and `breakdown` keeps the two apart for display.
 */

export const TAX_RATE = 0.0825;
export const GIFT_WRAP_FEE = 4.99;
export const COD_FEE = 3;
/** Points can pay at most this share of an order. */
const MAX_POINTS_SHARE = 0.5;

export interface TotalsLine {
  unitPrice: number;
  quantity: number;
  giftWrap: boolean;
}

interface GiftCardTender {
  code: string;
  /** Remaining balance (USD). */
  balance: number;
}

export interface TotalsInput {
  lines: readonly TotalsLine[];
  /** Promotion discount (`evaluatePromotions().discount`). */
  discount?: number;
  /** A free-delivery promotion applies (standard delivery only). */
  freeShipping?: boolean;
  method?: FulfilmentMethod;
  cashOnDelivery?: boolean;
  /** Points the customer asked to redeem (capped by the balance and MAX_POINTS_SHARE). */
  points?: number;
  pointsBalance?: number;
  giftCards?: readonly GiftCardTender[];
}

export interface TotalsBreakdown {
  units: number;
  /** Delivery charge without the cash-on-delivery fee. */
  delivery: number;
  codFee: number;
  wrappedLines: number;
  /** Merchandise the tax is charged on. */
  taxable: number;
  /** Everything the order costs, before points and gift cards. */
  grandTotal: number;
  /** Most points this order accepts (balance and the 50% cap). */
  maxPoints: number;
  pointsRedeemed: number;
  giftCards: Array<{ code: string; amount: number; remaining: number }>;
}

export type CartTotals = OrderTotals & { breakdown: TotalsBreakdown };

export const pointsToMoney = (points: number) => fromCents(Math.max(Math.floor(points), 0));

const clampInt = (value: number, max: number) =>
  Math.min(Math.max(Math.floor(Number(value) || 0), 0), Math.max(max, 0));

export function computeTotals({
  lines,
  discount = 0,
  freeShipping = false,
  method = "standard",
  cashOnDelivery = false,
  points = 0,
  pointsBalance = 0,
  giftCards = [],
}: TotalsInput): CartTotals {
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + toCents(line.unitPrice) * line.quantity, 0);
  const discountCents = Math.min(Math.max(toCents(discount), 0), subtotal);
  const wrappedLines = lines.filter((line) => line.giftWrap && line.quantity > 0).length;
  const giftWrap = wrappedLines * toCents(GIFT_WRAP_FEE);
  const delivery = units > 0 ? toCents(shippingCost(method, freeShipping)) : 0;
  const codFee =
    units > 0 && cashOnDelivery && shippingMethodOf(method).delivers ? toCents(COD_FEE) : 0;
  const taxable = subtotal - discountCents;
  const tax = Math.round(taxable * TAX_RATE);
  const grandTotal = taxable + delivery + codFee + giftWrap + tax;

  // 1 point = 1 cent.
  const maxPoints = Math.min(
    clampInt(pointsBalance, Infinity),
    Math.floor(grandTotal * MAX_POINTS_SHARE)
  );
  const pointsRedeemed = clampInt(points, maxPoints);
  let remaining = grandTotal - pointsRedeemed;

  const tenders = giftCards.map((card) => {
    const balance = Math.max(toCents(card.balance), 0);
    const amount = Math.min(balance, remaining);
    remaining -= amount;
    return { code: card.code, amount: fromCents(amount), remaining: fromCents(balance - amount) };
  });
  const giftCardTotal = tenders.reduce((sum, tender) => sum + toCents(tender.amount), 0);

  return {
    subtotal: fromCents(subtotal),
    discount: fromCents(discountCents),
    shipping: fromCents(delivery + codFee),
    giftWrap: fromCents(giftWrap),
    tax: fromCents(tax),
    giftCards: fromCents(giftCardTotal),
    points: fromCents(pointsRedeemed),
    total: fromCents(remaining),
    breakdown: {
      units,
      delivery: fromCents(delivery),
      codFee: fromCents(codFee),
      wrappedLines,
      taxable: fromCents(taxable),
      grandTotal: fromCents(grandTotal),
      maxPoints,
      pointsRedeemed,
      giftCards: tenders,
    },
  };
}

/** How far the order is from free standard delivery (null threshold = no such offer). */
export function freeShippingProgress(subtotal: number, threshold: number | null) {
  if (threshold === null || threshold <= 0) return null;
  const remaining = fromCents(Math.max(toCents(threshold) - toCents(subtotal), 0));
  return {
    threshold,
    remaining,
    reached: remaining === 0,
    percent: Math.min(Math.round((subtotal / threshold) * 100), 100),
  };
}

/**
 * Splits the cash-on-delivery fee back out of a stored order's `shipping` (see the note at the top
 * of this file).
 */
export function deliveryParts(totals: Pick<OrderTotals, "shipping">, cashOnDelivery: boolean) {
  const codFee = cashOnDelivery ? Math.min(COD_FEE, totals.shipping) : 0;
  return { delivery: fromCents(toCents(totals.shipping) - toCents(codFee)), codFee };
}
