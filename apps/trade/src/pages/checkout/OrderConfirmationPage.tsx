import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowRight,
  ClipboardCheck,
  Copy,
  FileText,
  PackageCheck,
  Receipt,
  Store,
  Truck,
  UserCheck,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Money,
  PageContainer,
  buttonVariants,
  toast,
} from "@nb/ui";
import { useInvoiceStore } from "@/entities/invoice";
import { findBranch } from "@nb/commerce/location";
import { OrderStatusBadge, canViewOrder, useOrderByNumber } from "@/entities/order";
import { useCompanies, useCurrentUser } from "@/entities/user";
import { SuccessMark } from "./ui/SuccessMark";

function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 p-4 sm:p-5">
      <dt className="text-xs font-medium tracking-wide text-fg-subtle uppercase">{label}</dt>
      <dd className="min-w-0 font-medium text-fg">{children}</dd>
    </div>
  );
}

export default function OrderConfirmationPage() {
  const { t, formatDate } = useI18n();
  const { orderNumber } = useParams();
  const user = useCurrentUser();
  const order = useOrderByNumber(orderNumber);
  const companies = useCompanies();
  const invoice = useInvoiceStore(
    (state) => state.invoices.find((item) => item.id === order?.invoiceId) ?? null
  );
  usePageMeta({ title: t("checkout.confirmation.metaTitle"), noIndex: true });

  if (!order || !canViewOrder(order, user)) {
    return (
      <PageContainer>
        <EmptyState
          title={t("checkout.confirmation.notFoundTitle")}
          description={t("checkout.confirmation.notFoundBody")}
          action={
            <Link to="/account/orders" className={buttonVariants({})}>
              {t("checkout.confirmation.viewOrders")}
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const pending = order.status === "pending_approval";
  const pickup = order.shippingMethod === "pickup";
  const branch = findBranch(order.pickupBranchId);
  const company = companies.find((item) => item.id === order.companyId) ?? null;
  const terms = invoice?.paymentTerms ?? company?.paymentTerms ?? "NET30";

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(order.number);
      toast.success(t("common.copied"));
    } catch {
      /* clipboard unavailable: the number stays visible and selectable */
    }
  };

  const steps: Array<{ id: string; icon: ReactNode; text: string }> = [
    ...(pending
      ? [
          {
            id: "approval",
            icon: <UserCheck />,
            text: t("checkout.confirmation.step.approval", { company: company?.name ?? "" }),
          },
        ]
      : []),
    { id: "processing", icon: <PackageCheck />, text: t("checkout.confirmation.step.processing") },
    order.paymentMethod === "card"
      ? { id: "payment", icon: <Receipt />, text: t("checkout.confirmation.step.card") }
      : invoice
        ? {
            id: "payment",
            icon: <Receipt />,
            text: t("checkout.confirmation.step.invoice", {
              invoice: invoice.number,
              terms: t(`invoices.terms.${terms}`),
            }),
          }
        : { id: "payment", icon: <Receipt />, text: t("checkout.confirmation.step.invoiceLater") },
    pickup
      ? {
          id: "delivery",
          icon: <Store />,
          text: t("checkout.confirmation.step.pickup", { branch: branch?.name ?? "" }),
        }
      : { id: "delivery", icon: <Truck />, text: t("checkout.confirmation.step.shipping") },
  ];

  return (
    <PageContainer className="max-w-3xl">
      <section className="flex flex-col items-center text-center">
        <SuccessMark tone={pending ? "warning" : "success"} />
        <h1 className="mt-6 animate-fade-up text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
          {pending ? t("checkout.confirmation.titlePending") : t("checkout.confirmation.title")}
        </h1>
        <p className="mt-2 max-w-xl animate-fade-up text-fg-muted [animation-delay:120ms]">
          {pending
            ? t("checkout.confirmation.bodyPending")
            : t("checkout.confirmation.bodyProcessing", { email: order.buyerEmail })}
        </p>
      </section>

      <Card className="mt-8 animate-fade-up [animation-delay:200ms]">
        <dl className="grid divide-border max-sm:divide-y sm:grid-cols-2 sm:[&>*]:border-border sm:[&>*:nth-child(n+3)]:border-t sm:[&>*:nth-child(odd)]:border-e">
          <Fact label={t("checkout.confirmation.orderNumber")}>
            <span className="flex items-center gap-2">
              <span className="truncate font-mono text-lg">{order.number}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => void copyNumber()}
                aria-label={t("checkout.confirmation.copyNumber")}
              >
                <Copy aria-hidden="true" />
              </Button>
            </span>
          </Fact>
          <Fact label={t("checkout.confirmation.status")}>
            <OrderStatusBadge status={order.status} />
          </Fact>
          <Fact
            label={
              pickup
                ? t("checkout.confirmation.pickupFrom")
                : t("checkout.confirmation.estimatedDelivery")
            }
          >
            {order.estimatedDelivery ? formatDate(order.estimatedDelivery, "long") : t("common.na")}
            {pickup && branch && (
              <span className="block text-sm font-normal text-fg-muted">{branch.name}</span>
            )}
          </Fact>
          <Fact label={t("checkout.confirmation.total")}>
            <Money value={order.totals.total} className="text-lg" />
            <span className="ms-2 inline-flex">
              <Badge tone={order.paymentMethod === "card" ? "neutral" : "info"}>
                {order.paymentMethod === "card"
                  ? t("checkout.paymentMethod.card")
                  : t(`invoices.terms.${terms}`)}
              </Badge>
            </span>
          </Fact>
        </dl>
      </Card>

      <Card className="mt-5 animate-fade-up p-5 [animation-delay:280ms] sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
          <ClipboardCheck className="size-5 text-primary" aria-hidden="true" />
          {t("checkout.confirmation.nextSteps")}
        </h2>
        <ol className="mt-4 flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={step.id} className="flex items-start gap-3 text-sm text-fg-muted">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary-soft-fg tabular-nums">
                {index + 1}
              </span>
              <span className="flex min-w-0 flex-1 items-start gap-2 pt-1">
                <span className="mt-0.5 shrink-0 text-fg-subtle [&_svg]:size-4" aria-hidden="true">
                  {step.icon}
                </span>
                {step.text}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="mt-8 flex animate-fade-up flex-col gap-2 [animation-delay:360ms] sm:flex-row sm:justify-center">
        <Link to={`/account/orders/${order.number}`} className={buttonVariants({ size: "lg" })}>
          {t("checkout.confirmation.viewOrder")}
          <ArrowRight className="flip-rtl" aria-hidden="true" />
        </Link>
        {order.invoiceId && (
          <Link
            to={`/account/invoices/${order.invoiceId}`}
            className={buttonVariants({ size: "lg", variant: "secondary" })}
          >
            <FileText aria-hidden="true" />
            {t("checkout.confirmation.viewInvoice")}
          </Link>
        )}
        <Link to="/products" className={buttonVariants({ size: "lg", variant: "ghost" })}>
          {t("cart.continueShopping")}
        </Link>
      </div>
    </PageContainer>
  );
}
