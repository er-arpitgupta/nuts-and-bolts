import { track } from "@/entities/analytics";
import { cartActions, maxQuantityFor } from "@/entities/cart";
import { giftCardActions } from "@/entities/gift-card";
import { loyaltyActions } from "@/entities/loyalty";
import { notify } from "@/entities/notification";
import { findOrder, orderActions, type Order, type ReturnRequest } from "@/entities/order";
import type { RetailProduct } from "@/entities/product";
import { subscriptionActions } from "@/entities/subscription";

/**
 * Customer actions on placed orders, with their side effects across the shop (points, gift
 * cards, subscriptions, notifications and analytics).
 */

/** Cancels an order and unwinds what it did. False when it can't be cancelled any more. */
export function cancelOrder(number: string, reason?: string): boolean {
  const order = findOrder(number);
  if (!order || !orderActions.cancel(number, reason)) return false;
  giftCardActions.refundOrder(number);
  if (order.customerId) loyaltyActions.reverseOrder(order.customerId, number);
  subscriptionActions.cancelForOrder(number);
  notify([order.customerId], "order_cancelled", { number }, `/account/orders/${number}`);
  track("refund", { transaction_id: number, value: order.totals.total, currency: "USD" });
  return true;
}

/** Adds every line of an order that can still be bought to the cart. Returns the units added. */
export function buyAgain(order: Order, byId: ReadonlyMap<number, RetailProduct>): number {
  let added = 0;
  for (const line of order.lines) {
    if (line.gift) continue;
    const product = byId.get(line.productId);
    if (!product) continue;
    const variantId =
      line.variantId && product.variants.some((variant) => variant.id === line.variantId)
        ? line.variantId
        : null;
    if (line.variantId && !variantId) continue;
    const quantity = Math.min(line.quantity, maxQuantityFor(product, variantId));
    if (quantity <= 0) continue;
    cartActions.add(product, { variantId, quantity });
    track("add_to_cart", {
      productId: product.id,
      quantity,
      price: product.price,
      source: "buy_again",
    });
    added += quantity;
  }
  return added;
}

type ReturnInput = Omit<
  ReturnRequest,
  "id" | "number" | "createdAt" | "status" | "refundAmount" | "events"
>;

/** Files a return request and lets the customer know it arrived. */
export function requestReturn(input: ReturnInput): ReturnRequest {
  const request = orderActions.requestReturn(input);
  notify([input.customerId], "return_requested", { number: request.number }, "/account/returns");
  return request;
}

/**
 * Expected refund for returned lines: their price, less their share of the discounts, plus their
 * share of the tax. Delivery and gift wrap are not refunded.
 */
export function estimatedRefund(order: Order, lines: ReturnRequest["lines"]): number {
  const cents = lines.reduce((sum, line) => {
    const ordered = order.lines.find(
      (candidate) =>
        candidate.productId === line.productId && candidate.variantId === line.variantId
    );
    return sum + Math.round((ordered?.unitPrice ?? 0) * 100) * line.quantity;
  }, 0);
  if (!cents || !order.totals.subtotal) return 0;
  const share = cents / 100 / order.totals.subtotal;
  const value = cents / 100 - order.totals.discount * share + order.totals.tax * share;
  return Math.max(Math.round(value * 100) / 100, 0);
}
