import type { Order } from "./types";

/** Orders that count as sales (not cancelled, payment not pending). */
export const countsAsSale = (order: Pick<Order, "status">) =>
  order.status !== "cancelled" && order.status !== "pending_payment";
