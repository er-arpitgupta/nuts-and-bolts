import {
  evaluatePromotions,
  unitPriceFor,
  type CartPromotions,
  type PricedItem,
  type Promotion,
} from "@/entities/promotion";
import type { RetailProduct } from "@/entities/product/model/types";
import { itemsSavings, itemsSubtotal, type CartItem } from "./cart";
import type { TotalsLine } from "./totals";

/** The cart as it will be ordered: what can be bought, the promotions and the free gifts. */
interface PricedCart {
  /** Lines that can be ordered. */
  available: CartItem[];
  /** Sold-out (or discontinued) lines: shown, but left out of totals and the order. */
  unavailable: CartItem[];
  promotions: CartPromotions;
  /** Free gift products of applied promotions (in stock only). */
  gifts: RetailProduct[];
  subtotal: number;
  /** Markdowns and flash sales against compare-at prices. */
  savings: number;
}

/** Cart lines in the shape the promotion engine prices. */
export const promotionItems = (items: readonly CartItem[]): PricedItem[] =>
  items.map((item) => ({
    productId: item.product.id,
    category: item.product.category,
    unitPrice: item.unitPrice,
    quantity: item.line.quantity,
  }));

export function priceCart({
  items,
  codes,
  promotions,
  byId,
  now,
  isFirstOrder,
}: {
  items: readonly CartItem[];
  codes: readonly string[];
  promotions: readonly Promotion[];
  byId: ReadonlyMap<number, RetailProduct>;
  now: number;
  isFirstOrder: boolean;
}): PricedCart {
  const available = items.filter((item) => item.available);
  const unavailable = items.filter((item) => !item.available);
  const evaluated = evaluatePromotions({
    items: promotionItems(available),
    codes,
    promotions,
    now,
    isFirstOrder,
  });
  const gifts = [...new Set(evaluated.gifts)]
    .map((id) => byId.get(id))
    .filter((product): product is RetailProduct => Boolean(product && product.stock > 0));
  return {
    available,
    unavailable,
    promotions: evaluated,
    gifts,
    subtotal: itemsSubtotal(available),
    savings: itemsSavings(available),
  };
}

/** Lines for `computeTotals` (gifts are free and never wrapped). */
export const totalsLines = (items: readonly CartItem[]): TotalsLine[] =>
  items.map((item) => ({
    unitPrice: item.unitPrice,
    quantity: item.line.quantity,
    giftWrap: item.line.giftWrap,
  }));

/** Saving of a subscribe & save line against buying it once today (per delivery). */
export function subscriptionSaving(
  item: Pick<CartItem, "product" | "unitPrice" | "line">,
  promotions: readonly Promotion[],
  now: number
): number {
  if (!item.line.subscription) return 0;
  const once = unitPriceFor(item.product, promotions, now);
  return Math.max(Math.round((once - item.unitPrice) * item.line.quantity * 100) / 100, 0);
}
