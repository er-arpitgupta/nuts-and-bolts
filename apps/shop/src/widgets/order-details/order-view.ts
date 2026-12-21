import { addDays } from "@nb/platform/lib/date";
import {
  CANCELLABLE,
  RETURNABLE,
  RETURN_WINDOW_DAYS,
  type Order,
  type OrderEvent,
  type OrderLine,
  type ReturnRequest,
} from "@/entities/order";

/** Pure helpers for showing an order: progress steps, parcel tracking, cancel and return rules. */

type ProgressStep =
  | "placed"
  | "processing"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "ready_for_pickup"
  | "collected";

const DELIVERY_STEPS: ProgressStep[] = [
  "placed",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
];
const PICKUP_STEPS: ProgressStep[] = ["placed", "processing", "ready_for_pickup", "collected"];

/** Steps of the order's journey and the current one (steps.length = all done). */
export function orderProgress(order: Pick<Order, "status" | "fulfilment">) {
  if (order.status === "cancelled") return null;
  const pickup = order.fulfilment.method === "click_collect";
  const steps = pickup ? PICKUP_STEPS : DELIVERY_STEPS;
  const done = steps.length;
  const current: Record<Order["status"], number> = pickup
    ? {
        pending_payment: 0,
        confirmed: 1,
        processing: 1,
        shipped: 1,
        out_for_delivery: 1,
        ready_for_pickup: 2,
        delivered: done,
        collected: done,
        returned: done,
        partially_returned: done,
        cancelled: 0,
      }
    : {
        pending_payment: 0,
        confirmed: 1,
        processing: 1,
        shipped: 2,
        out_for_delivery: 3,
        ready_for_pickup: 3,
        delivered: done,
        collected: done,
        returned: done,
        partially_returned: done,
        cancelled: 0,
      };
  return { steps, current: current[order.status] };
}

export const lastEvent = (order: Pick<Order, "events">, type: OrderEvent["type"]) =>
  [...order.events].reverse().find((event) => event.type === type) ?? null;

type TrackingStage = "label_created" | "in_transit" | "at_depot" | "out_for_delivery" | "delivered";
export const TRACKING_STAGES: TrackingStage[] = [
  "label_created",
  "in_transit",
  "at_depot",
  "out_for_delivery",
  "delivered",
];

/**
 * Simulated parcel progress: while shipped, it moves from the label to the local depot as the
 * estimated delivery date approaches.
 */
export function trackingProgress(
  order: Pick<Order, "status" | "events" | "fulfilment" | "createdAt">,
  now: number
): { stage: TrackingStage; percent: number } | null {
  if (["delivered", "collected", "returned", "partially_returned"].includes(order.status))
    return { stage: "delivered", percent: 100 };
  if (order.status === "out_for_delivery") return { stage: "out_for_delivery", percent: 85 };
  if (order.status !== "shipped") return null;
  const shipped = Date.parse(lastEvent(order, "shipped")?.at ?? order.createdAt);
  const due = Date.parse(order.fulfilment.estimatedDelivery ?? "") || shipped + 3 * 86_400_000;
  const fraction = Math.min(Math.max((now - shipped) / Math.max(due - shipped, 1), 0), 1);
  const stage: TrackingStage =
    fraction < 0.2 ? "label_created" : fraction < 0.65 ? "in_transit" : "at_depot";
  return { stage, percent: Math.round(10 + fraction * 60) };
}

/** When the order reached the customer (delivered or collected), if it did. */
export function receivedAt(order: Pick<Order, "events">): string | null {
  return (lastEvent(order, "delivered") ?? lastEvent(order, "collected"))?.at ?? null;
}

/** Last day a return can be started (RETURN_WINDOW_DAYS after delivery). */
export function returnDeadline(order: Pick<Order, "events">): Date | null {
  const received = receivedAt(order);
  return received ? addDays(received, RETURN_WINDOW_DAYS) : null;
}

export const canCancel = (order: Pick<Order, "status">) => CANCELLABLE.includes(order.status);

export function canReturn(order: Pick<Order, "status" | "events">, now: number): boolean {
  if (!RETURNABLE.includes(order.status)) return false;
  const deadline = returnDeadline(order);
  return deadline !== null && deadline.getTime() > now;
}

export const lineKeyOf = (line: Pick<OrderLine, "productId" | "variantId">) =>
  `${line.productId}|${line.variantId ?? ""}`;

/** Units of each line that can still be returned (ordered minus open or refunded returns). */
export function returnableQuantities(
  order: Pick<Order, "lines" | "number">,
  returns: readonly Pick<ReturnRequest, "orderNumber" | "status" | "lines">[]
): Map<string, number> {
  const requested = new Map<string, number>();
  for (const request of returns) {
    if (request.orderNumber !== order.number || request.status === "rejected") continue;
    for (const line of request.lines) {
      const key = lineKeyOf(line);
      requested.set(key, (requested.get(key) ?? 0) + line.quantity);
    }
  }
  const ordered = new Map<string, number>();
  for (const line of order.lines) {
    if (line.gift) continue;
    const key = lineKeyOf(line);
    ordered.set(key, (ordered.get(key) ?? 0) + line.quantity);
  }
  const result = new Map<string, number>();
  for (const [key, quantity] of ordered)
    result.set(key, Math.max(quantity - (requested.get(key) ?? 0), 0));
  return result;
}

/** Units of a line in refunded returns ("1 returned"). */
export function returnedUnits(
  order: Pick<Order, "number">,
  returns: readonly Pick<ReturnRequest, "orderNumber" | "status" | "lines">[],
  line: Pick<OrderLine, "productId" | "variantId">
): number {
  return returns
    .filter((request) => request.orderNumber === order.number && request.status === "refunded")
    .flatMap((request) => request.lines)
    .filter((candidate) => lineKeyOf(candidate) === lineKeyOf(line))
    .reduce((sum, candidate) => sum + candidate.quantity, 0);
}

/** Colour and size of a variant id ("85:navy:M"), to show in the current language. */
export function variantParts(variantId: string | null): {
  color: string | null;
  size: string | null;
} {
  if (!variantId) return { color: null, size: null };
  const [, color = "-", size = "-"] = variantId.split(":");
  return { color: color === "-" ? null : color, size: size === "-" ? null : size };
}

export function variantText(
  line: Pick<OrderLine, "variantId" | "variantLabel">,
  colorLabel: (id: string) => string
): string | null {
  const { color, size } = variantParts(line.variantId);
  if (!color && !size) return line.variantLabel;
  return [color ? colorLabel(color) : null, size].filter(Boolean).join(" / ");
}
