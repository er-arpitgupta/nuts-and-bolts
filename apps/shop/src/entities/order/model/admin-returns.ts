import { notify } from "@/entities/notification";
import { orderActions, useOrdersStore } from "./store";
import type { Order, OrderLine, ReturnRequest } from "./types";

/** Back-office return handling: valuing returned items, decisions and refunds. */

/** The order line a returned item came from (same variant, else same product). */
export function lineForReturn(
  order: Pick<Order, "lines">,
  item: ReturnRequest["lines"][number]
): OrderLine | null {
  return (
    order.lines.find(
      (line) => line.productId === item.productId && line.variantId === item.variantId
    ) ??
    order.lines.find((line) => line.productId === item.productId) ??
    null
  );
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Value of the returned items at the price paid: the default refund. */
export function returnValue(order: Pick<Order, "lines">, request: Pick<ReturnRequest, "lines">) {
  return round2(
    request.lines.reduce(
      (sum, item) => sum + (lineForReturn(order, item)?.unitPrice ?? 0) * item.quantity,
      0
    )
  );
}

/** Most that can still be refunded on the order (what was charged minus earlier refunds). */
export function refundableAmount(
  order: Pick<Order, "number" | "totals">,
  returns: readonly ReturnRequest[],
  excludeId?: string
): number {
  const refunded = returns
    .filter(
      (request) =>
        request.orderNumber === order.number &&
        request.status === "refunded" &&
        request.id !== excludeId
    )
    .reduce((sum, request) => sum + (request.refundAmount ?? 0), 0);
  return Math.max(round2(order.totals.total + order.totals.giftCards - refunded), 0);
}

/** Problem with a refund amount: not positive or above what is refundable. */
export function refundProblem(amount: number, max: number): "positive" | "tooHigh" | null {
  if (!Number.isFinite(amount) || amount <= 0) return "positive";
  if (round2(amount) > round2(max)) return "tooHigh";
  return null;
}

const findReturn = (id: string) =>
  useOrdersStore.getState().returns.find((request) => request.id === id) ?? null;

/** Approves or declines a requested return and tells the customer. */
export function decideReturnRequest(id: string, approve: boolean, note = ""): boolean {
  const request = findReturn(id);
  if (!request || request.status !== "requested") return false;
  orderActions.decideReturn(id, approve, note.trim() || undefined);
  notify(
    [request.customerId],
    approve ? "return_approved" : "return_rejected",
    { number: request.number },
    "/account/returns"
  );
  return true;
}

/** The parcel arrived back at the warehouse. */
export function receiveReturn(id: string): boolean {
  const request = findReturn(id);
  if (!request || request.status !== "approved") return false;
  orderActions.markReturnReceived(id);
  return true;
}

/** Refunds an approved or received return; `amountLabel` is the amount as the customer reads it. */
export function refundReturn(id: string, amount: number, amountLabel: string): boolean {
  const request = findReturn(id);
  if (!request || (request.status !== "approved" && request.status !== "received")) return false;
  orderActions.refund(id, round2(amount));
  notify([request.customerId], "refund_issued", { amount: amountLabel }, "/account/returns");
  return true;
}
