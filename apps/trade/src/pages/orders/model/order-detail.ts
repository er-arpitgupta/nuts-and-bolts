import {
  FULFILMENT_STEPS,
  type Order,
  type OrderEvent,
  type OrderEventType,
  type OrderStatus,
} from "@/entities/order";

type ProgressStep = "placed" | "approval" | "processing" | "shipped" | "delivered";

const STEP_OF: Partial<Record<OrderStatus, ProgressStep>> = {
  pending_approval: "approval",
  processing: "processing",
  shipped: "shipped",
  delivered: "delivered",
};

/**
 * Steps for the order progress bar and the index of the active step (`steps.length` when every
 * step is done). The approval step only appears when the order needed approval. Rejected and
 * cancelled orders stopped early and have no progress (null).
 */
export function orderProgress(
  order: Pick<Order, "status" | "approval">
): { steps: ProgressStep[]; current: number } | null {
  if (order.status === "rejected" || order.status === "cancelled") return null;
  const steps: ProgressStep[] = [
    "placed",
    ...FULFILMENT_STEPS.filter(
      (status) => status !== "pending_approval" || order.approval.required
    ).flatMap((status) => STEP_OF[status] ?? []),
  ];
  const active: Record<
    "pending_approval" | "processing" | "shipped" | "delivered",
    ProgressStep | null
  > = {
    pending_approval: "approval",
    processing: "processing",
    shipped: "delivered",
    delivered: null,
  };
  const step = active[order.status];
  return { steps, current: step ? steps.indexOf(step) : steps.length };
}

/** Most recent event of a type (e.g. who cancelled and why). */
export const lastEvent = (order: Pick<Order, "events">, type: OrderEventType): OrderEvent | null =>
  [...order.events].reverse().find((event) => event.type === type) ?? null;

/** Amount above the buyer's spending limit (0 when there is no limit or the total is within it). */
export const amountOverLimit = (order: Pick<Order, "approval" | "totals">): number =>
  order.approval.limit === null
    ? 0
    : Math.max(Math.round((order.totals.total - order.approval.limit) * 100) / 100, 0);
