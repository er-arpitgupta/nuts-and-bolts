import { lastMonths, monthKey } from "@nb/platform/lib/date";
import { fromCents, toCents } from "@nb/platform/lib/money";
import { invoiceStatus, type Invoice } from "@/entities/invoice";
import { isOpenOrder, ordersInScope, type Order } from "@/entities/order";
import { quoteStatus, type Quote } from "@/entities/quote";
import type { User } from "@/entities/user";
import { pendingApprovals } from "@/pages/approvals/model/approvals";

/**
 * Dashboard aggregations (pure). Buyers look at their own activity; approvers and admins can
 * switch between their own figures and the whole company's.
 */

export type DashboardScope = "mine" | "company";

/** Cancelled and rejected orders were never bought, so they don't count as spend. */
export const countsTowardSpend = (order: Pick<Order, "status">): boolean =>
  order.status !== "cancelled" && order.status !== "rejected";

export const dashboardOrders = (
  orders: readonly Order[],
  user: User | null,
  scope: DashboardScope
): Order[] => ordersInScope(orders, user, scope);

export function dashboardInvoices(
  invoices: readonly Invoice[],
  user: User | null,
  scope: DashboardScope
): Invoice[] {
  if (!user) return [];
  return invoices.filter((invoice) =>
    scope === "mine" ? invoice.userId === user.id : invoice.companyId === user.companyId
  );
}

export function dashboardQuotes(
  quotes: readonly Quote[],
  user: User | null,
  scope: DashboardScope
): Quote[] {
  if (!user) return [];
  return quotes.filter((quote) =>
    scope === "mine" ? quote.userId === user.id : quote.companyId === user.companyId
  );
}

const sumTotals = (orders: readonly Order[]) =>
  fromCents(orders.reduce((total, order) => total + toCents(order.totals.total), 0));

/** Spend in the calendar month and the calendar year of `now`. */
export function spendSummary(orders: readonly Order[], now: Date) {
  const month = monthKey(now);
  const year = now.getFullYear();
  const spend = orders.filter(countsTowardSpend);
  const thisMonth = spend.filter((order) => monthKey(order.createdAt) === month);
  const thisYear = spend.filter((order) => new Date(order.createdAt).getFullYear() === year);
  return {
    month: { amount: sumTotals(thisMonth), count: thisMonth.length },
    yearToDate: { amount: sumTotals(thisYear), count: thisYear.length },
  };
}

/** Spend per month for the last `count` months (oldest first), including empty months. */
export function monthlySpend(
  orders: readonly Order[],
  now: Date,
  count = 6
): Array<{ key: string; date: Date; total: number }> {
  const totals = new Map<string, number>();
  for (const order of orders) {
    if (!countsTowardSpend(order)) continue;
    const key = monthKey(order.createdAt);
    totals.set(key, (totals.get(key) ?? 0) + toCents(order.totals.total));
  }
  return lastMonths(count, now).map((key) => {
    const [year, month] = key.split("-").map(Number) as [number, number];
    return { key, date: new Date(year, month - 1, 1), total: fromCents(totals.get(key) ?? 0) };
  });
}

/** Pending orders the user has to decide on (other buyers of the company; everyone for the operator). */
export const approvalsWaiting = pendingApprovals;

/** The user's own orders that are waiting for an approver. */
export const ownPendingOrders = (orders: readonly Order[], user: User | null): Order[] =>
  user
    ? orders.filter((order) => order.userId === user.id && order.status === "pending_approval")
    : [];

export const openOrderCount = (orders: readonly Order[]): number =>
  orders.filter(isOpenOrder).length;

/** Quotes priced by the store and still valid: the buyer has to accept or decline them. */
export const quotesReady = (quotes: readonly Quote[], now: Date): Quote[] =>
  quotes.filter((quote) => quoteStatus(quote, now) === "quoted");

export function unpaidInvoices(invoices: readonly Invoice[], now: Date) {
  const outstanding = invoices.filter((invoice) =>
    ["open", "overdue"].includes(invoiceStatus(invoice, now))
  );
  const overdue = outstanding
    .filter((invoice) => invoiceStatus(invoice, now) === "overdue")
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return { outstanding, overdue };
}

export type AttentionItem =
  | { kind: "approval"; id: string; order: Order }
  | { kind: "overdue"; id: string; invoice: Invoice }
  | { kind: "quote"; id: string; quote: Quote }
  | { kind: "pending"; id: string; order: Order };

/**
 * "Needs your attention": orders to approve, overdue invoices, quotes ready to review and the
 * user's own orders waiting for approval, in that order of urgency.
 */
export function attentionItems(
  input: {
    orders: readonly Order[];
    invoices: readonly Invoice[];
    quotes: readonly Quote[];
    user: User | null;
    now: Date;
  },
  limit = 6
): AttentionItem[] {
  const { orders, invoices, quotes, user, now } = input;
  const items: AttentionItem[] = [
    ...approvalsWaiting(orders, user).map((order) => ({
      kind: "approval" as const,
      id: `approval-${order.id}`,
      order,
    })),
    ...unpaidInvoices(invoices, now).overdue.map((invoice) => ({
      kind: "overdue" as const,
      id: `overdue-${invoice.id}`,
      invoice,
    })),
    ...quotesReady(quotes, now).map((quote) => ({
      kind: "quote" as const,
      id: `quote-${quote.id}`,
      quote,
    })),
    ...ownPendingOrders(orders, user).map((order) => ({
      kind: "pending" as const,
      id: `pending-${order.id}`,
      order,
    })),
  ];
  return items.slice(0, limit);
}
