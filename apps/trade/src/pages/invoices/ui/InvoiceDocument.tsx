import type { ReactNode } from "react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { DescriptionList, Money } from "@nb/ui";
import type { Invoice, InvoiceStatus } from "@/entities/invoice";
import type { Order } from "@/entities/order";
import { AddressBlock, type Company } from "@/entities/user";
import { LogoMark } from "@nb/commerce/shell";
import { SELLER } from "../model/invoices";

const STAMP: Record<InvoiceStatus, string> = {
  paid: "border-success text-success",
  overdue: "border-danger text-danger",
  open: "border-info text-info",
  void: "border-border-strong text-fg-subtle",
};

function TotalRow({
  label,
  children,
  strong = false,
}: {
  label: ReactNode;
  children: ReactNode;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-6 py-1.5",
        strong && "mt-1 border-t-2 border-fg pt-3 text-base font-bold"
      )}
    >
      <dt className={cn(!strong && "text-fg-muted")}>{label}</dt>
      <dd className="text-end tabular-nums">{children}</dd>
    </div>
  );
}

/** Printable A4-style invoice: seller, bill-to, references, lines, totals, status stamp and remittance details. */
export function InvoiceDocument({
  invoice,
  order,
  company,
  status,
}: {
  invoice: Invoice;
  order: Order | null;
  company: Company | null;
  status: InvoiceStatus;
}) {
  const { t, formatDate, formatNumber, formatMoney } = useI18n();
  const usd = (value: number, className?: string) => (
    <Money value={value} currency="USD" className={className} />
  );
  const totals = order?.totals ?? null;
  const amountDue = status === "open" || status === "overdue" ? invoice.amount : 0;

  return (
    <article
      aria-labelledby="invoice-heading"
      className="relative mx-auto w-full max-w-[210mm] overflow-hidden rounded-2xl border border-border bg-surface p-6 text-sm text-fg shadow-card sm:p-10 md:p-12 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute end-5 top-8 -rotate-12 rounded-lg border-2 px-2 py-0.5 text-sm font-black tracking-[0.2em] uppercase opacity-70 select-none sm:end-12 sm:top-32 sm:border-4 sm:px-4 sm:py-1 sm:text-3xl print:top-24",
          STAMP[status]
        )}
      >
        {t(`invoices.status.${status}`)}
      </div>
      <p className="sr-only">
        {t("invoices.doc.statusLabel", { status: t(`invoices.status.${status}`) })}
      </p>

      <header className="flex flex-col-reverse justify-between gap-6 border-b border-border pb-8 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <LogoMark className="size-11 shrink-0" />
          <div>
            <p className="text-base font-bold text-fg">{SELLER.name}</p>
            <address className="mt-1 text-xs leading-5 text-fg-muted not-italic">
              {SELLER.lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
              <span className="block">{SELLER.email}</span>
              <span className="block tabular-nums">{SELLER.phone}</span>
              <span className="block">{t("invoices.doc.taxIdValue", { id: SELLER.taxId })}</span>
            </address>
          </div>
        </div>
        <div className="sm:text-end">
          <h2 id="invoice-heading" className="text-3xl font-bold tracking-tight text-fg uppercase">
            {t("invoices.doc.heading")}
          </h2>
          <p className="mt-1 font-mono text-sm text-fg-muted">{invoice.number}</p>
        </div>
      </header>

      <section className="grid gap-8 py-8 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
            {t("invoices.doc.billTo")}
          </h3>
          <p className="font-semibold text-fg">{company?.name ?? invoice.buyerName}</p>
          {order?.billingAddress ? (
            <AddressBlock
              address={order.billingAddress}
              className="text-sm leading-6 text-fg-muted not-italic"
            />
          ) : null}
          {company?.taxId && (
            <p className="mt-1 text-xs text-fg-muted">
              {t("invoices.doc.taxIdValue", { id: company.taxId })}
            </p>
          )}
        </div>
        <DescriptionList
          columns={2}
          items={[
            {
              term: t("invoices.doc.number"),
              details: <span className="font-mono">{invoice.number}</span>,
            },
            {
              term: t("invoices.doc.order"),
              details: <span className="font-mono">{invoice.orderNumber}</span>,
            },
            { term: t("invoices.doc.po"), details: invoice.poNumber || t("common.na") },
            { term: t("invoices.doc.orderedBy"), details: invoice.buyerName },
            { term: t("invoices.doc.issued"), details: formatDate(invoice.issuedAt) },
            { term: t("invoices.doc.due"), details: formatDate(invoice.dueAt) },
            { term: t("invoices.doc.terms"), details: t(`invoices.terms.${invoice.paymentTerms}`) },
          ]}
        />
      </section>

      <div>
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{t("invoices.doc.linesCaption")}</caption>
          <thead>
            <tr className="border-b-2 border-fg text-xs tracking-wide text-fg-muted uppercase">
              <th scope="col" className="py-2 pe-3 text-start font-semibold">
                {t("invoices.doc.description")}
              </th>
              <th scope="col" className="hidden px-3 py-2 text-end font-semibold sm:table-cell">
                {t("invoices.doc.qty")}
              </th>
              <th scope="col" className="hidden px-3 py-2 text-end font-semibold sm:table-cell">
                {t("invoices.doc.unitPrice")}
              </th>
              <th scope="col" className="py-2 ps-3 text-end font-semibold">
                {t("invoices.doc.amount")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {order?.lines.length ? (
              order.lines.map((line) => (
                <tr key={line.productId} className="break-inside-avoid">
                  <td className="py-3 pe-3 align-top">
                    <p className="font-medium text-fg">{line.title}</p>
                    <p className="font-mono text-xs text-fg-subtle">
                      {t("orders.lines.sku", { sku: line.sku })}
                    </p>
                    <p className="mt-0.5 text-xs text-fg-muted tabular-nums sm:hidden">
                      {t("invoices.doc.qtyAtPrice", {
                        quantity: line.quantity,
                        price: formatMoney(line.unitPrice, { currency: "USD" }),
                      })}
                    </p>
                  </td>
                  <td className="hidden px-3 py-3 text-end align-top tabular-nums sm:table-cell">
                    {formatNumber(line.quantity)}
                  </td>
                  <td className="hidden px-3 py-3 text-end align-top sm:table-cell">
                    {usd(line.unitPrice)}
                  </td>
                  <td className="py-3 ps-3 text-end align-top font-medium">
                    {usd(line.lineTotal)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="py-6 text-center text-fg-muted">
                  {t("invoices.doc.noLines")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex justify-end">
        <dl className="w-full max-w-xs text-sm">
          {totals && (
            <>
              <TotalRow label={t("invoices.doc.subtotal")}>{usd(totals.subtotal)}</TotalRow>
              <TotalRow label={t("invoices.doc.shipping")}>{usd(totals.shipping)}</TotalRow>
              <TotalRow label={t("invoices.doc.tax")}>{usd(totals.tax)}</TotalRow>
            </>
          )}
          <TotalRow label={t("invoices.doc.total")} strong>
            {usd(invoice.amount)}
          </TotalRow>
          <TotalRow label={t("invoices.doc.amountDue")}>
            {usd(amountDue, "font-semibold text-fg")}
          </TotalRow>
          {invoice.paidAt && status === "paid" && (
            <p className="mt-1 text-end text-xs text-success">
              {t("invoices.doc.paidOn", { date: formatDate(invoice.paidAt) })}
            </p>
          )}
          {invoice.voidedAt && status === "void" && (
            <p className="mt-1 text-end text-xs text-fg-subtle">
              {t("invoices.doc.voidedOn", { date: formatDate(invoice.voidedAt) })}
            </p>
          )}
        </dl>
      </div>

      <footer className="mt-10 grid gap-6 border-t border-border pt-6 text-xs text-fg-muted sm:grid-cols-2 print:break-inside-avoid">
        <div>
          <h3 className="mb-2 font-semibold tracking-wide text-fg uppercase">
            {t("invoices.doc.remittance")}
          </h3>
          <p className="mb-2">{t("invoices.doc.remitBody", { number: invoice.number })}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt>{t("invoices.doc.bank")}</dt>
            <dd className="text-fg">{SELLER.bank.name}</dd>
            <dt>{t("invoices.doc.account")}</dt>
            <dd className="font-mono text-fg">{SELLER.bank.account}</dd>
            <dt>{t("invoices.doc.routing")}</dt>
            <dd className="font-mono text-fg">{SELLER.bank.routing}</dd>
            <dt>{t("invoices.doc.swift")}</dt>
            <dd className="font-mono text-fg">{SELLER.bank.swift}</dd>
          </dl>
        </div>
        <div className="flex flex-col gap-2 sm:text-end">
          <p>{t("invoices.doc.questions", { email: SELLER.email, phone: SELLER.phone })}</p>
          <p>{t("invoices.doc.currency")}</p>
          <p className="mt-auto text-sm font-semibold text-fg">{t("invoices.doc.thanks")}</p>
        </div>
      </footer>
    </article>
  );
}
