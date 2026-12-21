import { useState } from "react";
import { Link, useParams } from "react-router";
import { CreditCard, Download, Package, Printer, SearchX, ShieldAlert } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { downloadText } from "@nb/platform/lib/download";
import { Button, EmptyState, PageHeader, buttonVariants } from "@nb/ui";
import { InvoiceStatusBadge, invoiceStatus, useInvoiceStore } from "@/entities/invoice";
import { useOrderStore } from "@/entities/order";
import { useCompanies, useCurrentUser } from "@/entities/user";
import { useNow } from "@/pages/orders/model/useNow";
import { useLightPrint } from "@/pages/orders/model/useLightPrint";
import { canViewInvoice, invoiceDocumentCsv } from "./model/invoices";
import { InvoiceDocument } from "./ui/InvoiceDocument";
import { PayInvoiceDialog } from "./ui/PayInvoiceDialog";

export default function InvoiceDetailPage() {
  const { invoiceId = "" } = useParams();
  const { t } = useI18n();
  const user = useCurrentUser();
  const now = useNow();
  const invoice = useInvoiceStore(
    (state) => state.invoices.find((item) => item.id === invoiceId) ?? null
  );
  const order = useOrderStore((state) =>
    invoice ? (state.orders.find((item) => item.id === invoice.orderId) ?? null) : null
  );
  const company = useCompanies().find((item) => item.id === invoice?.companyId) ?? null;
  const [payOpen, setPayOpen] = useState(false);
  const allowed = Boolean(invoice && canViewInvoice(invoice, user));
  useLightPrint();

  usePageMeta({
    title:
      invoice && allowed
        ? t("invoices.detail.title", { number: invoice.number })
        : t("invoices.detail.notFoundTitle"),
    noIndex: true,
  });

  const back = { to: "/account/invoices", label: t("invoices.detail.back") };

  if (!invoice || !allowed) {
    const missing = !invoice;
    const title = t(missing ? "invoices.detail.notFoundTitle" : "invoices.detail.forbiddenTitle");
    return (
      <>
        <PageHeader title={title} back={back} />
        <EmptyState
          icon={missing ? <SearchX /> : <ShieldAlert />}
          title={title}
          description={t(
            missing ? "invoices.detail.notFoundBody" : "invoices.detail.forbiddenBody"
          )}
          action={
            <Link to="/account/invoices" className={buttonVariants({ variant: "secondary" })}>
              {t("invoices.detail.back")}
            </Link>
          }
        />
      </>
    );
  }

  const status = invoiceStatus(invoice, now);
  const payable = status === "open" || status === "overdue";

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          back={back}
          title={t("invoices.detail.title", { number: invoice.number })}
          badge={<InvoiceStatusBadge status={status} />}
          actions={
            <>
              {payable && (
                <Button icon={<CreditCard />} onClick={() => setPayOpen(true)}>
                  {t("invoices.detail.payNow")}
                </Button>
              )}
              <Button variant="secondary" icon={<Printer />} onClick={() => window.print()}>
                {t("invoices.detail.print")}
              </Button>
              <Button
                variant="secondary"
                icon={<Download />}
                onClick={() =>
                  downloadText(`${invoice.number}.csv`, invoiceDocumentCsv(invoice, order, t))
                }
              >
                {t("invoices.detail.downloadCsv")}
              </Button>
              {order && (
                <Link
                  to={`/account/orders/${order.number}`}
                  className={buttonVariants({ variant: "ghost" })}
                >
                  <Package aria-hidden="true" />
                  {t("invoices.detail.viewOrder")}
                </Link>
              )}
            </>
          }
        />
      </div>

      <InvoiceDocument invoice={invoice} order={order} company={company} status={status} />

      <PayInvoiceDialog
        open={payOpen && payable}
        invoice={invoice}
        onClose={() => setPayOpen(false)}
      />
    </>
  );
}
