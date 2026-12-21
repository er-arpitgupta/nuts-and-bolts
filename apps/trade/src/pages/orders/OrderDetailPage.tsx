import { Link, useParams } from "react-router";
import { SearchX, ShieldAlert } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { EmptyState, PageHeader, buttonVariants } from "@nb/ui";
import { useInvoiceStore, type PaymentTermsCode } from "@/entities/invoice";
import { OrderStatusBadge, canViewOrder, useOrderByNumber, type Order } from "@/entities/order";
import { useCompanies, useCurrentUser } from "@/entities/user";
import { useNow } from "./model/useNow";
import { useLightPrint } from "./model/useLightPrint";
import { FulfilmentPanel } from "./ui/FulfilmentPanel";
import { OrderActions } from "./ui/OrderActions";
import { OrderDeliveryCard, OrderNotesCard, OrderPaymentCard } from "./ui/OrderInfo";
import { OrderLines } from "./ui/OrderLines";
import { OrderProgress } from "./ui/OrderProgress";
import { OrderTimeline } from "./ui/OrderTimeline";
import { OrderTotals } from "./ui/OrderTotals";
import { TrackingCard } from "./ui/TrackingCard";

/** Payment terms of an order: from its invoice, else prepaid for card orders, else the company's terms. */
function useOrderTerms(order: Order | null): PaymentTermsCode | null {
  const invoiceTerms = useInvoiceStore((state) =>
    order?.invoiceId
      ? (state.invoices.find((invoice) => invoice.id === order.invoiceId)?.paymentTerms ?? null)
      : null
  );
  const companyTerms =
    useCompanies().find((company) => company.id === order?.companyId)?.paymentTerms ?? null;
  if (!order) return null;
  return invoiceTerms ?? (order.paymentMethod === "card" ? "PREPAID" : companyTerms);
}

export default function OrderDetailPage() {
  const { orderNumber = "" } = useParams();
  const { t, formatDate } = useI18n();
  const user = useCurrentUser();
  const order = useOrderByNumber(orderNumber);
  const terms = useOrderTerms(order);
  const now = useNow();
  const allowed = Boolean(order && canViewOrder(order, user));
  useLightPrint();

  usePageMeta({
    title:
      order && allowed
        ? t("orders.detail.title", { number: order.number })
        : t("orders.detail.notFoundTitle"),
    noIndex: true,
  });

  const back = { to: "/account/orders", label: t("orders.detail.back") };
  const backLink = (
    <Link to="/account/orders" className={buttonVariants({ variant: "secondary" })}>
      {t("orders.detail.back")}
    </Link>
  );

  if (!order || !allowed) {
    const missing = !order;
    return (
      <>
        <PageHeader
          title={t(missing ? "orders.detail.notFoundTitle" : "orders.detail.forbiddenTitle")}
          back={back}
        />
        <EmptyState
          icon={missing ? <SearchX /> : <ShieldAlert />}
          title={t(missing ? "orders.detail.notFoundTitle" : "orders.detail.forbiddenTitle")}
          description={
            missing
              ? t("orders.detail.notFoundBody", { number: orderNumber })
              : t("orders.detail.forbiddenBody")
          }
          action={backLink}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        back={back}
        title={t("orders.detail.title", { number: order.number })}
        badge={<OrderStatusBadge status={order.status} />}
        description={t("orders.detail.placed", {
          date: formatDate(order.createdAt, "long"),
          name: order.buyerName,
        })}
        actions={<OrderActions order={order} />}
      />

      <div className="flex flex-col gap-6">
        <OrderProgress order={order} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <TrackingCard order={order} />
            <OrderLines order={order} />
            <div className="flex flex-col gap-6 lg:hidden">
              <FulfilmentPanel order={order} />
              <OrderTotals order={order} />
            </div>
            <div className="grid gap-6 md:grid-cols-2 print:grid-cols-2">
              <OrderDeliveryCard order={order} />
              <OrderPaymentCard order={order} terms={terms} />
            </div>
            <OrderNotesCard order={order} />
            <div className="lg:hidden">
              <OrderTimeline order={order} now={now} />
            </div>
          </div>
          {/* Desktop sidebar; on smaller screens the same cards are placed in the flow above. */}
          <div className="hidden min-w-0 flex-col gap-6 lg:flex">
            <FulfilmentPanel order={order} />
            <OrderTotals order={order} />
            <OrderTimeline order={order} now={now} />
          </div>
        </div>
      </div>
    </>
  );
}
