import { toCsv } from "@nb/platform/lib/csv";
import { can } from "@/entities/user/model/rules";
import type { User } from "@/entities/user/model/types";
import type { Order, OrderStatus } from "./types";

/** Order rules (pure). */

/** An order needs approval when its total is above the buyer's spending limit. */
export const needsApproval = (user: Pick<User, "orderLimit">, total: number) =>
  user.orderLimit !== null && total > user.orderLimit;

type OrderScope = "mine" | "company" | "all";

/** Orders a user may open: their own, their company's (approvers/admins) or all (super admin). */
export function canViewOrder(order: Order, user: User | null): boolean {
  if (!user) return false;
  if (user.isSuperAdmin) return true;
  if (order.userId === user.id) return true;
  return can(user, "viewCompanyOrders") && order.companyId === user.companyId;
}

export function ordersInScope(
  orders: readonly Order[],
  user: User | null,
  scope: OrderScope
): Order[] {
  if (!user) return [];
  return orders
    .filter((order) => {
      if (scope === "mine") return order.userId === user.id;
      if (scope === "company")
        return order.companyId === user.companyId && canViewOrder(order, user);
      return canViewOrder(order, user);
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Submitted orders that are not shipped yet can be cancelled by the buyer or an approver. */
export function canCancelOrder(order: Order, user: User | null): boolean {
  if (!user || !["pending_approval", "processing"].includes(order.status)) return false;
  return (
    order.userId === user.id ||
    user.isSuperAdmin ||
    (can(user, "approveOrders") && order.companyId === user.companyId)
  );
}

/** Approvers of the same company (not the buyer themself) decide on pending orders. */
export function canApproveOrder(order: Order, user: User | null): boolean {
  if (!user || order.status !== "pending_approval") return false;
  if (user.isSuperAdmin) return true;
  return (
    can(user, "approveOrders") && order.companyId === user.companyId && order.userId !== user.id
  );
}

export const canFulfilOrder = (order: Order, user: User | null) =>
  Boolean(user?.isSuperAdmin) && ["processing", "shipped"].includes(order.status);

export const isOpenOrder = (order: Order) =>
  ["pending_approval", "processing", "shipped"].includes(order.status);

export const orderUnits = (order: Order) =>
  order.lines.reduce((total, line) => total + line.quantity, 0);

export const STATUS_TONE: Record<
  OrderStatus,
  "warning" | "info" | "primary" | "success" | "danger" | "neutral"
> = {
  pending_approval: "warning",
  processing: "info",
  shipped: "primary",
  delivered: "success",
  rejected: "danger",
  cancelled: "neutral",
};

/** Progress steps for the order timeline (rejected/cancelled orders stop early). */
export const FULFILMENT_STEPS: OrderStatus[] = [
  "pending_approval",
  "processing",
  "shipped",
  "delivered",
];

export function ordersToCsv(
  orders: readonly Order[],
  headers: [string, string, string, string, string, string, string],
  statusLabel: (status: OrderStatus) => string
): string {
  return toCsv([
    headers,
    ...orders.map((order) => [
      order.number,
      order.createdAt.slice(0, 10),
      statusLabel(order.status),
      order.buyerName,
      order.poNumber,
      orderUnits(order),
      order.totals.total.toFixed(2),
    ]),
  ]);
}
