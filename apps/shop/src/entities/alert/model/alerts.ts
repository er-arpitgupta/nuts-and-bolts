import { createId } from "@nb/platform/lib/id";
import { normalizeEmail } from "@nb/commerce/account";
import { stockFor, type RetailProduct } from "@/entities/product";
import type { AlertInput, AlertOwner, AlertType, ProductAlert } from "./types";

/** Back-in-stock and price-drop alert rules (pure, unit-tested). */

const cents = (amount: number) => Math.round(amount * 100);

/**
 * Whether an alert is the owner's: a customer's own alerts plus any they left as a guest with their
 * e-mail address; a guest's alerts are the guest alerts with their e-mail address.
 */
export function belongsTo(
  alert: Pick<ProductAlert, "customerId" | "email">,
  owner: AlertOwner
): boolean {
  if (owner.customerId && alert.customerId === owner.customerId) return true;
  const email = owner.email ? normalizeEmail(owner.email) : "";
  return email !== "" && alert.customerId === null && alert.email === email;
}

export interface AlertTarget {
  type: AlertType;
  productId: number;
  variantId: string | null;
}

/** The owner's alert that is still waiting for this product (and variant), if any. */
export function pendingAlertFor(
  alerts: readonly ProductAlert[],
  target: AlertTarget,
  owner: AlertOwner
): ProductAlert | null {
  return (
    alerts.find(
      (alert) =>
        !alert.triggeredAt &&
        alert.type === target.type &&
        alert.productId === target.productId &&
        alert.variantId === target.variantId &&
        belongsTo(alert, owner)
    ) ?? null
  );
}

export function createAlert(input: AlertInput, now: Date = new Date()): ProductAlert {
  return {
    ...input,
    email: input.email ? normalizeEmail(input.email) : null,
    targetPrice: input.type === "price_drop" ? input.targetPrice : null,
    id: createId("alr"),
    createdAt: now.toISOString(),
    triggeredAt: null,
  };
}

/** Adds an alert, replacing the owner's waiting alert for the same thing (e.g. a new target price). */
export function upsertAlert(alerts: readonly ProductAlert[], alert: ProductAlert): ProductAlert[] {
  const duplicate = pendingAlertFor(alerts, alert, {
    customerId: alert.customerId,
    email: alert.email,
  });
  return [alert, ...alerts.filter((current) => current !== duplicate)];
}

/** The price a price-drop alert waits for: the shopper's target, or any drop from the price then. */
export const watchedPrice = (alert: Pick<ProductAlert, "targetPrice" | "priceAtCreation">) =>
  alert.targetPrice ?? alert.priceAtCreation;

/** Whether the product (or the chosen variant) can be bought again. */
export const isBackInStock = (product: RetailProduct, variantId: string | null) =>
  stockFor(product, variantId) > 0;

interface DueAlert {
  alert: ProductAlert;
  product: RetailProduct;
  /** Today's unit price (USD). */
  price: number;
}

/**
 * Waiting alerts whose condition is met now: the product or variant is back in stock, or today's
 * price (`priceOf`, flash sales included) is below the watched price. Alerts for products that are
 * no longer sold keep waiting.
 */
export function dueAlerts(
  alerts: readonly ProductAlert[],
  byId: ReadonlyMap<number, RetailProduct>,
  priceOf: (product: RetailProduct) => number
): DueAlert[] {
  const due: DueAlert[] = [];
  for (const alert of alerts) {
    if (alert.triggeredAt) continue;
    const product = byId.get(alert.productId);
    if (!product) continue;
    const price = priceOf(product);
    const met =
      alert.type === "back_in_stock"
        ? isBackInStock(product, alert.variantId)
        : cents(price) < cents(watchedPrice(alert));
    if (met) due.push({ alert, product, price });
  }
  return due;
}

export function markTriggered(
  alerts: readonly ProductAlert[],
  ids: readonly string[],
  at: string
): ProductAlert[] {
  const triggered = new Set(ids);
  return alerts.map((alert) =>
    triggered.has(alert.id) && !alert.triggeredAt ? { ...alert, triggeredAt: at } : alert
  );
}

/** The owner's alerts: waiting ones first, newest first within each group. */
export function alertsOf(alerts: readonly ProductAlert[], owner: AlertOwner): ProductAlert[] {
  return alerts
    .filter((alert) => belongsTo(alert, owner))
    .sort(
      (a, b) =>
        Number(Boolean(a.triggeredAt)) - Number(Boolean(b.triggeredAt)) ||
        b.createdAt.localeCompare(a.createdAt)
    );
}
