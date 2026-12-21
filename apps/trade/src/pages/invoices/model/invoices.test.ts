import { describe, expect, it } from "vitest";
import type { MessageKey } from "@nb/platform/i18n";
import { parseCsv } from "@nb/platform/lib/csv";
import { makeInvoice, makeOrder, makeUser } from "@/pages/orders/model/test-fixtures";
import {
  canViewInvoice,
  daysOverdue,
  invoiceCsvHeaders,
  invoiceDocumentCsv,
  invoiceSummary,
  invoicesInScope,
  invoicesToCsv,
} from "./invoices";

const now = new Date("2026-12-16T12:00:00.000Z");
const t = (key: MessageKey) => `[${key}]`;

describe("invoice scope", () => {
  const buyer = makeUser({ id: "buyer" });
  const colleague = makeUser({ id: "colleague" });
  const approver = makeUser({ id: "approver", role: "approver" });
  const operator = makeUser({ id: "op", role: "admin", isSuperAdmin: true, companyId: "store" });
  const own = makeInvoice({ id: "own", userId: "buyer", issuedAt: "2026-12-01T00:00:00.000Z" });
  const teammate = makeInvoice({
    id: "team",
    userId: "colleague",
    issuedAt: "2026-12-05T00:00:00.000Z",
  });
  const otherCompany = makeInvoice({
    id: "other",
    userId: "x",
    companyId: "co-b",
    issuedAt: "2026-12-03T00:00:00.000Z",
  });
  const all = [own, teammate, otherCompany];

  it("shows buyers their own invoices, approvers their company's and the operator everything", () => {
    expect(invoicesInScope(all, buyer).map((invoice) => invoice.id)).toEqual(["own"]);
    expect(invoicesInScope(all, colleague).map((invoice) => invoice.id)).toEqual(["team"]);
    expect(invoicesInScope(all, approver).map((invoice) => invoice.id)).toEqual(["team", "own"]);
    expect(invoicesInScope(all, operator).map((invoice) => invoice.id)).toEqual([
      "team",
      "other",
      "own",
    ]);
    expect(canViewInvoice(otherCompany, approver)).toBe(false);
    expect(canViewInvoice(own, null)).toBe(false);
  });
});

describe("invoiceSummary", () => {
  it("adds up outstanding, overdue and recently paid invoices in cents", () => {
    const summary = invoiceSummary(
      [
        makeInvoice({ id: "open", amount: 0.1, dueAt: "2026-12-30T00:00:00.000Z" }),
        makeInvoice({ id: "late", amount: 0.2, dueAt: "2026-12-01T00:00:00.000Z" }),
        makeInvoice({ id: "paid", amount: 50, paidAt: "2026-11-01T00:00:00.000Z" }),
        makeInvoice({ id: "paid-long-ago", amount: 70, paidAt: "2026-06-01T00:00:00.000Z" }),
        makeInvoice({ id: "void", amount: 999, voidedAt: "2026-12-02T00:00:00.000Z" }),
      ],
      now
    );
    expect(summary.outstanding).toEqual({ amount: 0.3, count: 2 });
    expect(summary.overdue).toEqual({ amount: 0.2, count: 1 });
    expect(summary.paidRecently).toEqual({ amount: 50, count: 1 });
  });
});

describe("daysOverdue", () => {
  it("counts whole days past the due date, at least one, and zero when not overdue", () => {
    expect(daysOverdue(makeInvoice({ dueAt: "2026-12-06T12:00:00.000Z" }), now)).toBe(10);
    expect(daysOverdue(makeInvoice({ dueAt: "2026-12-16T06:00:00.000Z" }), now)).toBe(1);
    expect(daysOverdue(makeInvoice({ dueAt: "2026-12-20T00:00:00.000Z" }), now)).toBe(0);
    expect(
      daysOverdue(
        makeInvoice({ dueAt: "2026-12-06T00:00:00.000Z", paidAt: "2026-12-07T00:00:00.000Z" }),
        now
      )
    ).toBe(0);
  });
});

describe("invoice CSV", () => {
  it("exports translated headers, statuses and terms with amounts in USD", () => {
    const rows = parseCsv(
      invoicesToCsv([makeInvoice({ dueAt: "2026-12-01T00:00:00.000Z", amount: 12.5 })], t, now)
    );
    expect(rows[0]).toEqual(invoiceCsvHeaders(t));
    expect(rows[0]).toHaveLength(9);
    expect(rows[1]).toEqual([
      "INV-1",
      "ORD-1",
      "PO-77",
      "Bea Buyer",
      "2026-12-01",
      "2026-12-01",
      "[invoices.status.overdue]",
      "[invoices.terms.NET30]",
      "12.50",
    ]);
  });

  it("exports one invoice with its lines and totals", () => {
    const order = makeOrder({ total: 100 });
    const rows = parseCsv(invoiceDocumentCsv(makeInvoice(), order, t));
    expect(rows).toContainEqual(["SKU-1", "Hex bolt", "10", "5.00", "50.00"]);
    expect(rows.at(-1)).toEqual(["", "[invoices.doc.total]", "", "", "100.00"]);
  });
});
