import { approveOrder, canApproveOrder, type Order } from "@/entities/order";
import { can, type User } from "@/entities/user";

/** Approval queue helpers. */

/** Pending orders the user can decide on (other buyers of their company; every company for the operator), oldest first. */
export const pendingApprovals = (orders: readonly Order[], user: User | null): Order[] =>
  orders
    .filter((order) => canApproveOrder(order, user))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

/** Orders approved or rejected in the user's company (all companies for the operator), latest decision first. */
export function approvalHistory(orders: readonly Order[], user: User | null): Order[] {
  if (!user || !can(user, "approveOrders")) return [];
  return orders
    .filter(
      (order) =>
        order.approval.decidedAt && (user.isSuperAdmin || order.companyId === user.companyId)
    )
    .sort((a, b) => (b.approval.decidedAt ?? "").localeCompare(a.approval.decidedAt ?? ""));
}

/** A decided order is rejected, or was approved (later statuses all follow an approval). */
export const decisionOf = (order: Pick<Order, "status">): "approved" | "rejected" =>
  order.status === "rejected" ? "rejected" : "approved";

/** Approves several orders one after the other; returns how many succeeded and failed. */
export async function approveMany(actor: User, orderIds: readonly string[], comment = "") {
  let approved = 0;
  let failed = 0;
  for (const orderId of orderIds) {
    const result = await approveOrder(actor, orderId, comment);
    if (result.ok) approved += 1;
    else failed += 1;
  }
  return { approved, failed };
}
