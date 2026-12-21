import { describe, expect, it } from "vitest";
import { buildInvoice, invoiceStatus, outstandingBalance, type Invoice } from "./invoice";

const base = {
  orderId: "o",
  orderNumber: "ORD-1",
  companyId: "co",
  userId: "u",
  buyerName: "B",
  poNumber: "",
  paymentTerms: "NET30" as const,
  amount: 100,
};

describe("invoices", () => {
  it("sets the due date from the payment terms and numbers invoices uniquely", () => {
    const now = new Date("2026-01-01T10:00:00Z");
    const first = buildInvoice(base, [], { now, paid: false });
    expect(first.dueAt).toBe("2026-01-31T10:00:00.000Z");
    const second = buildInvoice(base, [first], { now });
    expect(second.number).not.toBe(first.number);
    expect(buildInvoice({ ...base, paymentTerms: "PREPAID" }, [], { now, paid: true }).paidAt).toBe(
      now.toISOString()
    );
  });

  it("derives open, overdue, paid and void", () => {
    const invoice = buildInvoice(base, [], { now: new Date("2026-01-01T00:00:00Z") });
    expect(invoiceStatus(invoice, new Date("2026-01-15"))).toBe("open");
    expect(invoiceStatus(invoice, new Date("2026-03-01"))).toBe("overdue");
    expect(invoiceStatus({ ...invoice, paidAt: "2026-01-02" }, new Date("2026-03-01"))).toBe(
      "paid"
    );
    expect(invoiceStatus({ ...invoice, voidedAt: "2026-01-02" })).toBe("void");
  });

  it("sums only unpaid invoices of the company", () => {
    const make = (amount: number, extra: Partial<Invoice> = {}) => ({
      ...buildInvoice({ ...base, amount }, []),
      ...extra,
    });
    const invoices = [
      make(100.1),
      make(200.2),
      make(50, { paidAt: "x" }),
      make(70, { voidedAt: "x" }),
      make(10, { companyId: "other" }),
    ];
    expect(outstandingBalance(invoices, "co")).toBe(300.3);
  });
});
