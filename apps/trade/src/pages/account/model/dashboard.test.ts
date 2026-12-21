import { describe, expect, it } from "vitest";
import { makeInvoice, makeOrder, makeQuote, makeUser } from "@/pages/orders/model/test-fixtures";
import {
  approvalsWaiting,
  attentionItems,
  countsTowardSpend,
  dashboardInvoices,
  dashboardOrders,
  dashboardQuotes,
  monthlySpend,
  openOrderCount,
  ownPendingOrders,
  quotesReady,
  spendSummary,
  unpaidInvoices,
} from "./dashboard";

const now = new Date(2026, 11, 16, 12);
const at = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day, 12).toISOString();

const buyer = makeUser({ id: "buyer", orderLimit: 2500 });
const colleague = makeUser({ id: "colleague" });
const approver = makeUser({ id: "approver", role: "approver" });

describe("spend", () => {
  const orders = [
    makeOrder({ id: "a", createdAt: at(2026, 12, 2), total: 100.1 }),
    makeOrder({ id: "b", createdAt: at(2026, 12, 15), total: 200.2, status: "delivered" }),
    makeOrder({ id: "c", createdAt: at(2026, 12, 3), total: 999, status: "cancelled" }),
    makeOrder({ id: "d", createdAt: at(2026, 12, 4), total: 999, status: "rejected" }),
    makeOrder({ id: "e", createdAt: at(2026, 9, 20), total: 50 }),
    makeOrder({ id: "f", createdAt: at(2025, 12, 20), total: 70 }),
  ];

  it("ignores cancelled and rejected orders", () => {
    expect(countsTowardSpend({ status: "cancelled" })).toBe(false);
    expect(countsTowardSpend({ status: "rejected" })).toBe(false);
    expect(countsTowardSpend({ status: "pending_approval" })).toBe(true);
  });

  it("sums the current month and the calendar year to date", () => {
    expect(spendSummary(orders, now)).toEqual({
      month: { amount: 300.3, count: 2 },
      yearToDate: { amount: 350.3, count: 3 },
    });
  });

  it("buckets the last six months oldest first, including empty months", () => {
    const months = monthlySpend(orders, now, 6);
    expect(months.map((month) => month.key)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(months.map((month) => month.total)).toEqual([0, 0, 50, 0, 0, 300.3]);
    expect(months[0]!.date).toEqual(new Date(2026, 6, 1));
  });
});

describe("scope", () => {
  const orders = [
    makeOrder({ id: "mine", userId: "buyer", createdAt: at(2026, 12, 1) }),
    makeOrder({ id: "team", userId: "colleague", createdAt: at(2026, 12, 2) }),
    makeOrder({ id: "other", userId: "x", companyId: "co-b", createdAt: at(2026, 12, 3) }),
  ];

  it("limits orders, invoices and quotes to the user or their company", () => {
    expect(dashboardOrders(orders, approver, "company").map((order) => order.id)).toEqual([
      "team",
      "mine",
    ]);
    expect(dashboardOrders(orders, buyer, "mine").map((order) => order.id)).toEqual(["mine"]);
    const invoices = [
      makeInvoice({ id: "i1", userId: "buyer" }),
      makeInvoice({ id: "i2", userId: "colleague" }),
      makeInvoice({ id: "i3", userId: "x", companyId: "co-b" }),
    ];
    expect(dashboardInvoices(invoices, buyer, "mine").map((invoice) => invoice.id)).toEqual(["i1"]);
    expect(dashboardInvoices(invoices, approver, "company").map((invoice) => invoice.id)).toEqual([
      "i1",
      "i2",
    ]);
    const quotes = [makeQuote({ id: "q1" }), makeQuote({ id: "q2", userId: "colleague" })];
    expect(dashboardQuotes(quotes, buyer, "mine").map((quote) => quote.id)).toEqual(["q1"]);
    expect(dashboardQuotes(quotes, null, "company")).toEqual([]);
  });
});

describe("counts", () => {
  const pendingMine = makeOrder({
    id: "p1",
    userId: "buyer",
    status: "pending_approval",
    createdAt: at(2026, 12, 14),
  });
  const pendingTeam = makeOrder({
    id: "p2",
    userId: "colleague",
    status: "pending_approval",
    createdAt: at(2026, 12, 10),
  });
  const pendingElsewhere = makeOrder({
    id: "p3",
    userId: "x",
    companyId: "co-b",
    status: "pending_approval",
  });
  const orders = [
    pendingMine,
    pendingTeam,
    pendingElsewhere,
    makeOrder({ id: "done", status: "delivered" }),
  ];

  it("counts open orders, own pending orders and approvals waiting for the approver", () => {
    expect(openOrderCount(orders)).toBe(3);
    expect(ownPendingOrders(orders, buyer).map((order) => order.id)).toEqual(["p1"]);
    expect(approvalsWaiting(orders, approver).map((order) => order.id)).toEqual(["p2", "p1"]);
    expect(approvalsWaiting(orders, colleague)).toEqual([]);
  });

  it("finds quotes ready to review and unpaid invoices", () => {
    const quotes = [
      makeQuote({ id: "ready" }),
      makeQuote({ id: "expired", validUntil: at(2026, 12, 1) }),
      makeQuote({ id: "new", status: "requested" }),
    ];
    expect(quotesReady(quotes, now).map((quote) => quote.id)).toEqual(["ready"]);
    const invoices = [
      makeInvoice({ id: "open", dueAt: at(2026, 12, 30) }),
      makeInvoice({ id: "late", dueAt: at(2026, 12, 1) }),
      makeInvoice({ id: "paid", paidAt: at(2026, 12, 2) }),
    ];
    const unpaid = unpaidInvoices(invoices, now);
    expect(unpaid.outstanding.map((invoice) => invoice.id)).toEqual(["open", "late"]);
    expect(unpaid.overdue.map((invoice) => invoice.id)).toEqual(["late"]);
  });

  it("lists what needs attention by urgency: approvals, overdue invoices, quotes, own pending orders", () => {
    const items = attentionItems({
      orders,
      invoices: [makeInvoice({ id: "late", dueAt: at(2026, 12, 1) })],
      quotes: [makeQuote({ id: "ready" })],
      user: approver,
      now,
    });
    expect(items.map((item) => item.kind)).toEqual(["approval", "approval", "overdue", "quote"]);

    const forBuyer = attentionItems({ orders, invoices: [], quotes: [], user: buyer, now });
    expect(forBuyer.map((item) => item.id)).toEqual(["pending-p1"]);
    expect(
      attentionItems(
        {
          orders,
          invoices: [],
          quotes: [makeQuote(), makeQuote({ id: "q2" })],
          user: approver,
          now,
        },
        3
      )
    ).toHaveLength(3);
  });
});
