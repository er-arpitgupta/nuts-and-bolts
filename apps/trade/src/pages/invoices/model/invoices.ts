import type { MessageKey } from "@nb/platform/i18n";
import { toCsv } from "@nb/platform/lib/csv";
import { addDays, daysBetween } from "@nb/platform/lib/date";
import { fromCents, toCents } from "@nb/platform/lib/money";
import { invoiceStatus, type Invoice, type InvoiceStatus } from "@/entities/invoice";
import type { Order } from "@/entities/order";
import { can, type User } from "@/entities/user";

/** Pure invoice helpers for the invoice list and the printable invoice. */

export const INVOICE_STATUSES: InvoiceStatus[] = ["open", "overdue", "paid", "void"];

/** The store issuing the invoices (shown on the document and used for remittance). */
export const SELLER = {
  name: "Nuts & Bolts Wholesale",
  lines: ["1200 Commerce Way, Suite 300", "Dallas, TX 75201", "US"],
  email: "billing@nutsandbolts.example",
  phone: "+1 (800) 555-0142",
  taxId: "US-12-3456789",
  bank: {
    name: "First Commerce Bank",
    account: "0012 3456 7890",
    routing: "111000025",
    swift: "FCBKUS44",
  },
} as const;

/** Invoices a user may see: their own (buyers), their company's (approvers, admins) or all (store operator). */
export function canViewInvoice(invoice: Invoice, user: User | null): boolean {
  if (!user) return false;
  if (user.isSuperAdmin || invoice.userId === user.id) return true;
  return can(user, "viewCompanyOrders") && invoice.companyId === user.companyId;
}

export const invoicesInScope = (invoices: readonly Invoice[], user: User | null): Invoice[] =>
  invoices
    .filter((invoice) => canViewInvoice(invoice, user))
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));

interface InvoiceSummary {
  outstanding: { amount: number; count: number };
  overdue: { amount: number; count: number };
  paidRecently: { amount: number; count: number };
}

/** Totals for the summary cards: open + overdue, overdue only, and paid in the last `days` days. */
export function invoiceSummary(invoices: readonly Invoice[], now: Date, days = 90): InvoiceSummary {
  const since = addDays(now, -days).getTime();
  const outstanding = { cents: 0, count: 0 };
  const overdue = { cents: 0, count: 0 };
  const paid = { cents: 0, count: 0 };
  for (const invoice of invoices) {
    const status = invoiceStatus(invoice, now);
    const cents = toCents(invoice.amount);
    if (status === "open" || status === "overdue") {
      outstanding.cents += cents;
      outstanding.count += 1;
    }
    if (status === "overdue") {
      overdue.cents += cents;
      overdue.count += 1;
    }
    if (status === "paid" && invoice.paidAt && new Date(invoice.paidAt).getTime() >= since) {
      paid.cents += cents;
      paid.count += 1;
    }
  }
  const done = ({ cents, count }: { cents: number; count: number }) => ({
    amount: fromCents(cents),
    count,
  });
  return { outstanding: done(outstanding), overdue: done(overdue), paidRecently: done(paid) };
}

/** Whole days an unpaid invoice is past its due date (0 when it is not overdue). */
export const daysOverdue = (invoice: Invoice, now: Date): number =>
  invoiceStatus(invoice, now) === "overdue" ? Math.max(daysBetween(invoice.dueAt, now), 1) : 0;

export const invoiceSearchText = (invoice: Invoice): string =>
  [invoice.number, invoice.orderNumber, invoice.poNumber, invoice.buyerName].join(" ");

export const statusRank = (invoice: Invoice, now: Date): number =>
  INVOICE_STATUSES.indexOf(invoiceStatus(invoice, now));

type Translate = (key: MessageKey) => string;

const LIST_HEADERS = [
  "invoices.csv.number",
  "invoices.csv.order",
  "invoices.csv.po",
  "invoices.csv.buyer",
  "invoices.csv.issued",
  "invoices.csv.due",
  "invoices.csv.status",
  "invoices.csv.terms",
  "invoices.csv.amount",
] as const satisfies readonly MessageKey[];

export const invoiceCsvHeaders = (t: Translate): string[] => LIST_HEADERS.map((key) => t(key));

/** CSV export of the invoice list (translated headers, statuses and terms; amounts in USD). */
export function invoicesToCsv(invoices: readonly Invoice[], t: Translate, now: Date): string {
  return toCsv([
    invoiceCsvHeaders(t),
    ...invoices.map((invoice) => [
      invoice.number,
      invoice.orderNumber,
      invoice.poNumber,
      invoice.buyerName,
      invoice.issuedAt.slice(0, 10),
      invoice.dueAt.slice(0, 10),
      t(`invoices.status.${invoiceStatus(invoice, now)}`),
      t(`invoices.terms.${invoice.paymentTerms}`),
      invoice.amount.toFixed(2),
    ]),
  ]);
}

const LINE_HEADERS = [
  "invoices.csv.sku",
  "invoices.csv.description",
  "invoices.csv.quantity",
  "invoices.csv.unitPrice",
  "invoices.csv.lineAmount",
] as const satisfies readonly MessageKey[];

/** One invoice as CSV: reference rows, its lines, then subtotal, shipping, tax and total. */
export function invoiceDocumentCsv(invoice: Invoice, order: Order | null, t: Translate): string {
  const totals = order?.totals;
  const summary = (key: MessageKey, amount: number) => ["", t(key), "", "", amount.toFixed(2)];
  return toCsv([
    [t("invoices.csv.number"), invoice.number],
    [t("invoices.csv.order"), invoice.orderNumber],
    [t("invoices.csv.po"), invoice.poNumber],
    [t("invoices.csv.issued"), invoice.issuedAt.slice(0, 10)],
    [t("invoices.csv.due"), invoice.dueAt.slice(0, 10)],
    [],
    LINE_HEADERS.map((key) => t(key)),
    ...(order?.lines ?? []).map((line) => [
      line.sku,
      line.title,
      line.quantity,
      line.unitPrice.toFixed(2),
      line.lineTotal.toFixed(2),
    ]),
    ...(totals
      ? [
          summary("invoices.doc.subtotal", totals.subtotal),
          summary("invoices.doc.shipping", totals.shipping),
          summary("invoices.doc.tax", totals.tax),
        ]
      : []),
    summary("invoices.doc.total", invoice.amount),
  ]);
}
