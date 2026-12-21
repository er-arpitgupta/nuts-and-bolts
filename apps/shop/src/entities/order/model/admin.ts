import { findBranch } from "@nb/commerce/location";
import { notify, type NotificationType } from "@/entities/notification";
import { findOrder, orderActions, useOrdersStore } from "./store";
import type { Order, OrderStatus } from "./types";

/**
 * Back-office order operations: the status workflow a store operator may follow, the customer
 * notification each step sends and parcel tracking (returns: ./admin-returns, lists: ./admin-export).
 */

/** Statuses an operator may move an order to from each status. */
const OPERATOR_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["processing", "shipped", "ready_for_pickup", "cancelled"],
  processing: ["shipped", "ready_for_pickup", "cancelled"],
  shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
  delivered: [],
  ready_for_pickup: ["collected", "cancelled"],
  collected: [],
  cancelled: [],
  returned: [],
  partially_returned: [],
};

const DELIVERY_ONLY: readonly OrderStatus[] = ["shipped", "out_for_delivery", "delivered"];
const COLLECT_ONLY: readonly OrderStatus[] = ["ready_for_pickup", "collected"];

/** Next statuses for this order (click & collect orders are collected, others delivered). */
export function nextStatuses(order: Pick<Order, "status" | "fulfilment">): OrderStatus[] {
  const collect = order.fulfilment.method === "click_collect";
  return OPERATOR_TRANSITIONS[order.status].filter((status) =>
    collect ? !DELIVERY_ONLY.includes(status) : !COLLECT_ONLY.includes(status)
  );
}

const STATUS_NOTIFICATION: Partial<Record<OrderStatus, NotificationType>> = {
  shipped: "order_shipped",
  out_for_delivery: "order_out_for_delivery",
  delivered: "order_delivered",
  ready_for_pickup: "order_ready_for_pickup",
  cancelled: "order_cancelled",
};

interface StatusNotification {
  type: NotificationType;
  params: Record<string, string | number>;
  link: string;
}

/** The notification a customer gets when their order reaches `status` (null when none). */
export function statusNotification(
  order: Pick<Order, "number" | "fulfilment">,
  status: OrderStatus
): StatusNotification | null {
  const type = STATUS_NOTIFICATION[status];
  if (!type) return null;
  const params: Record<string, string | number> = { number: order.number };
  if (status === "ready_for_pickup")
    params.store = findBranch(order.fulfilment.storeId)?.name ?? order.fulfilment.storeId ?? "";
  return { type, params, link: `/account/orders/${order.number}` };
}

interface StatusUpdateResult {
  ok: boolean;
  /** A notification was sent (signed-in customers only; guests get e-mails). */
  notified: boolean;
}

/**
 * Moves an order to `status` (if the workflow allows it), records the operator's note, refunds a
 * cancelled order and notifies the customer.
 */
export function updateOrderStatus(
  number: string,
  status: OrderStatus,
  { note = "", notifyCustomer = true }: { note?: string; notifyCustomer?: boolean } = {}
): StatusUpdateResult {
  const order = findOrder(number);
  if (!order || !nextStatuses(order).includes(status)) return { ok: false, notified: false };
  orderActions.setStatus(number, status, "operator", note.trim() || undefined);
  if (status === "cancelled")
    useOrdersStore.getState().update(number, (current) => ({
      ...current,
      payment: { ...current.payment, status: "refunded" },
    }));
  const notification = statusNotification(order, status);
  const notified = Boolean(notifyCustomer && notification && order.customerId);
  if (notified && notification)
    notify([order.customerId], notification.type, notification.params, notification.link);
  return { ok: true, notified };
}

/** Carriers offered when an order ships (brand names, not translated). */
export const CARRIERS = ["UPS", "FedEx", "DHL", "USPS", "Canada Post", "Purolator"] as const;
type Carrier = (typeof CARRIERS)[number];
export const TRACKING_MAX_LENGTH = 40;

const TRACKING_URLS: Record<Carrier, (number: string) => string> = {
  UPS: (n) => `https://www.ups.com/track?tracknum=${n}`,
  FedEx: (n) => `https://www.fedex.com/fedextrack/?trknbr=${n}`,
  DHL: (n) => `https://www.dhl.com/global-en/home/tracking.html?tracking-id=${n}`,
  USPS: (n) => `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}`,
  "Canada Post": (n) =>
    `https://www.canadapost-postescanada.ca/track-reperage/en#/search?searchFor=${n}`,
  Purolator: (n) => `https://www.purolator.com/en/shipping/tracker?pin=${n}`,
};

/** The carrier's public tracking page for a parcel. */
export const trackingUrl = (carrier: string, number: string) =>
  (TRACKING_URLS[carrier as Carrier] ?? TRACKING_URLS.UPS)(encodeURIComponent(number.trim()));

/** Field problems of the tracking form ("required" / "tooLong"), empty when valid. */
export function validateTracking(
  carrier: string,
  number: string
): { carrier?: "required"; number?: "required" | "tooLong" | "format" } {
  const errors: ReturnType<typeof validateTracking> = {};
  if (!CARRIERS.includes(carrier as Carrier)) errors.carrier = "required";
  const value = number.trim();
  if (!value) errors.number = "required";
  else if (value.length > TRACKING_MAX_LENGTH) errors.number = "tooLong";
  else if (!/^[A-Za-z0-9-]+$/.test(value)) errors.number = "format";
  return errors;
}

/** Adds the parcel's tracking (replacing any earlier one) without changing the status. */
export function addTracking(number: string, carrier: string, trackingNumber: string): boolean {
  if (!findOrder(number) || Object.keys(validateTracking(carrier, trackingNumber)).length)
    return false;
  const value = trackingNumber.trim().toUpperCase();
  orderActions.setTracking(number, { carrier, number: value, url: trackingUrl(carrier, value) });
  return true;
}

/** Ships an order: records the tracking, moves it to "shipped" and tells the customer. */
export function shipOrder(
  number: string,
  carrier: string,
  trackingNumber: string,
  options: { note?: string; notifyCustomer?: boolean } = {}
): StatusUpdateResult {
  const order = findOrder(number);
  if (!order || !nextStatuses(order).includes("shipped")) return { ok: false, notified: false };
  if (!addTracking(number, carrier, trackingNumber)) return { ok: false, notified: false };
  return updateOrderStatus(number, "shipped", options);
}
