import { addDays } from "@nb/platform/lib/date";
import { createDocumentNumber, createId } from "@nb/platform/lib/id";
import { fromCents, toCents } from "@nb/platform/lib/money";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";

export type InvoiceStatus = "open" | "overdue" | "paid" | "void";
export type PaymentTermsCode = "NET30" | "NET60" | "PREPAID";

export interface Invoice {
  id: string;
  number: string;
  orderId: string;
  orderNumber: string;
  companyId: string;
  userId: string;
  buyerName: string;
  poNumber: string;
  paymentTerms: PaymentTermsCode;
  amount: number;
  issuedAt: string;
  dueAt: string;
  paidAt: string | null;
  voidedAt: string | null;
}

const TERMS_DAYS: Record<PaymentTermsCode, number> = { NET30: 30, NET60: 60, PREPAID: 0 };

export function invoiceStatus(invoice: Invoice, now: Date = new Date()): InvoiceStatus {
  if (invoice.voidedAt) return "void";
  if (invoice.paidAt) return "paid";
  return new Date(invoice.dueAt).getTime() < now.getTime() ? "overdue" : "open";
}

/** Unpaid (open or overdue) invoice total for a company: what counts against its credit limit. */
export function outstandingBalance(
  invoices: readonly Invoice[],
  companyId: string,
  now = new Date()
): number {
  return fromCents(
    invoices
      .filter((invoice) => invoice.companyId === companyId)
      .filter((invoice) => ["open", "overdue"].includes(invoiceStatus(invoice, now)))
      .reduce((total, invoice) => total + toCents(invoice.amount), 0)
  );
}

export function buildInvoice(
  input: Omit<Invoice, "id" | "number" | "issuedAt" | "dueAt" | "paidAt" | "voidedAt">,
  existing: readonly Invoice[],
  { now = new Date(), paid = false }: { now?: Date; paid?: boolean } = {}
): Invoice {
  return {
    ...input,
    id: createId("inv"),
    number: createDocumentNumber(
      "INV",
      existing.map((invoice) => invoice.number),
      now
    ),
    issuedAt: now.toISOString(),
    dueAt: addDays(now, TERMS_DAYS[input.paymentTerms]).toISOString(),
    paidAt: paid ? now.toISOString() : null,
    voidedAt: null,
  };
}

interface InvoiceState {
  invoices: Invoice[];
  add(invoice: Invoice): void;
  update(id: string, updater: (invoice: Invoice) => Invoice): void;
}

export const useInvoiceStore = createPersistedStore<InvoiceState>(
  { name: "invoices", partialize: ({ invoices }) => ({ invoices }) },
  (set) => ({
    invoices: [],
    add: (invoice) => set((state) => ({ invoices: [invoice, ...state.invoices] })),
    update: (id, updater) =>
      set((state) => ({
        invoices: state.invoices.map((invoice) => (invoice.id === id ? updater(invoice) : invoice)),
      })),
  })
);

export function markInvoicePaid(invoiceId: string, now = new Date()): void {
  useInvoiceStore
    .getState()
    .update(invoiceId, (invoice) =>
      invoice.paidAt ? invoice : { ...invoice, paidAt: now.toISOString() }
    );
}

export function voidInvoiceForOrder(orderId: string, now = new Date()): void {
  const invoice = useInvoiceStore.getState().invoices.find((item) => item.orderId === orderId);
  if (invoice && !invoice.paidAt)
    useInvoiceStore
      .getState()
      .update(invoice.id, (item) => ({ ...item, voidedAt: now.toISOString() }));
}
