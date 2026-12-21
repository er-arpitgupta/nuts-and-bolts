import { useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router";
import {
  ArrowRight,
  ClipboardCheck,
  Copy,
  Mail,
  PackageCheck,
  Repeat,
  Star,
  Store,
  Truck,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { firstName } from "@nb/commerce/account";
import { findBranch } from "@nb/commerce/location";
import { Alert, Button, Card, EmptyState, PageContainer, buttonVariants, toast } from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import type { LoyaltyTier } from "@/entities/loyalty";
import { useOrder } from "@/entities/order";
import { isSessionOrder } from "@/features/checkout-place-order/session-orders";
import { tierName } from "@/features/checkout-place-order/place-order";
import { ReceiptActions } from "@/features/order-receipt/ReceiptActions";
import { FulfilmentSummary } from "@/widgets/order-details/FulfilmentSummary";
import { OrderLinesList } from "@/widgets/order-details/OrderLinesList";
import {
  OrderStatusBadge,
  OrderTotalsList,
  PaymentSummary,
} from "@/widgets/order-details/OrderParts";
import { CreateAccountCard } from "./ui/CreateAccountCard";
import { EmailPreviewDialog } from "./ui/EmailPreviewDialog";
import { SuccessMark } from "./ui/SuccessMark";

function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 p-4 sm:p-5">
      <dt className="text-xs font-medium tracking-wide text-fg-subtle uppercase">{label}</dt>
      <dd className="min-w-0 font-medium text-fg">{children}</dd>
    </div>
  );
}

interface ConfirmationState {
  pointsEarned?: number;
  tierUpgrade?: LoyaltyTier | null;
  createdAccount?: boolean;
}

export default function OrderConfirmationPage() {
  const { t, formatDate, formatDateTime, formatMoney } = useI18n();
  usePageMeta({ title: t("checkout.confirmation.metaTitle"), noIndex: true });
  const { orderNumber } = useParams();
  const location = useLocation();
  const customer = useCurrentCustomer();
  const order = useOrder(orderNumber);
  const [emailOpen, setEmailOpen] = useState(false);
  const state = (location.state ?? {}) as ConfirmationState;

  const allowed =
    order && ((customer && order.customerId === customer.id) || isSessionOrder(order.number));
  if (!order || !allowed)
    return (
      <PageContainer>
        <EmptyState
          titleAs="h1"
          title={t("checkout.confirmation.notFoundTitle")}
          description={t("checkout.confirmation.notFoundBody")}
          action={
            <Link to="/order-status" className={buttonVariants({})}>
              {t("checkout.confirmation.lookup")}
            </Link>
          }
        />
      </PageContainer>
    );

  const pickup = order.fulfilment.method === "click_collect";
  const branch = findBranch(order.fulfilment.storeId);
  const name = firstName(
    order.shippingAddress?.name ?? order.billingAddress?.name ?? customer?.name ?? ""
  );
  const hasSubscriptions = order.lines.some((line) => line.subscription);

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(order.number);
      toast.success(t("common.copied"));
    } catch {
      /* the number stays visible and selectable */
    }
  };

  const steps: Array<{ id: string; icon: ReactNode; text: string }> = [
    { id: "email", icon: <Mail />, text: t("checkout.confirmation.step.email") },
    { id: "prepare", icon: <PackageCheck />, text: t("checkout.confirmation.step.prepare") },
    pickup
      ? {
          id: "pickup",
          icon: <Store />,
          text: t("checkout.confirmation.step.pickup", { store: branch?.name ?? "" }),
        }
      : { id: "ship", icon: <Truck />, text: t("checkout.confirmation.step.ship") },
    ...(hasSubscriptions
      ? [
          {
            id: "subscription",
            icon: <Repeat />,
            text: t("checkout.confirmation.step.subscription"),
          },
        ]
      : []),
  ];

  return (
    <PageContainer className="max-w-3xl">
      <section className="flex flex-col items-center text-center">
        <SuccessMark />
        <h1 className="mt-6 animate-fade-up text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
          {name
            ? t("checkout.confirmation.title", { name })
            : t("checkout.confirmation.titleGuest")}
        </h1>
        <p className="mt-2 max-w-xl animate-fade-up text-fg-muted [animation-delay:120ms]">
          {pickup
            ? t("checkout.confirmation.bodyPickup", { email: order.email })
            : t("checkout.confirmation.body", { email: order.email })}
        </p>
      </section>

      {(order.pointsEarned > 0 || state.tierUpgrade) && (
        <Alert tone="success" className="mt-6 animate-fade-up [animation-delay:160ms]">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {order.pointsEarned > 0 && (
              <span className="flex items-center gap-1.5 font-medium text-fg">
                <Star className="size-4 text-accent" aria-hidden="true" />
                {t("checkout.confirmation.points", { points: order.pointsEarned })}
              </span>
            )}
            {state.tierUpgrade && (
              <span className="font-medium text-fg">
                {t("checkout.confirmation.tierUp", { tier: tierName(state.tierUpgrade) })}
              </span>
            )}
          </span>
        </Alert>
      )}

      <Card className="mt-6 animate-fade-up [animation-delay:200ms]">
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
          <Fact label={t("common.status")}>
            <OrderStatusBadge status={order.status} />
          </Fact>
          <Fact
            label={
              pickup
                ? t("checkout.confirmation.pickupFrom")
                : t("checkout.confirmation.estimatedDelivery")
            }
          >
            {pickup && branch ? (
              <>
                {branch.name}
                {order.fulfilment.estimatedDelivery && (
                  <span className="block text-sm font-normal text-fg-muted">
                    {formatDateTime(order.fulfilment.estimatedDelivery)}
                  </span>
                )}
              </>
            ) : order.fulfilment.estimatedDelivery ? (
              formatDate(order.fulfilment.estimatedDelivery, "long")
            ) : (
              t("common.na")
            )}
          </Fact>
          <Fact label={t("checkout.confirmation.total")}>
            <span className="text-lg tabular-nums">{formatMoney(order.totals.total)}</span>
            <span className="block text-sm font-normal text-fg-muted">
              {order.payment.detail ?? t(`payments.method.${order.payment.method}`)}
            </span>
          </Fact>
        </dl>
      </Card>

      <Card className="mt-5 animate-fade-up p-5 [animation-delay:240ms] sm:p-6">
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

      {!customer && order.customerId === null && <CreateAccountCard order={order} />}

      <Card className="mt-5 animate-fade-up p-5 [animation-delay:280ms] sm:p-6">
        <h2 className="text-base font-semibold text-fg">{t("checkout.summary.title")}</h2>
        <OrderLinesList lines={order.lines} compact className="mt-2" />
        <div className="mt-4 grid gap-6 border-t border-border pt-4 sm:grid-cols-2">
          <div className="flex flex-col gap-4">
            <FulfilmentSummary order={order} />
            <PaymentSummary order={order} />
          </div>
          <OrderTotalsList order={order} />
        </div>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
          <ReceiptActions order={order} size="sm" />
          <Button
            variant="ghost"
            size="sm"
            icon={<Mail aria-hidden="true" />}
            onClick={() => setEmailOpen(true)}
          >
            {t("checkout.confirmation.emailPreview")}
          </Button>
        </div>
      </Card>

      <div className="mt-8 flex animate-fade-up flex-col gap-2 [animation-delay:360ms] sm:flex-row sm:justify-center">
        {customer && order.customerId === customer.id && (
          <Link to={`/account/orders/${order.number}`} className={buttonVariants({ size: "lg" })}>
            {t("checkout.confirmation.viewOrder")}
            <ArrowRight className="flip-rtl" aria-hidden="true" />
          </Link>
        )}
        <Link
          to="/products"
          className={buttonVariants({ size: "lg", variant: customer ? "secondary" : "primary" })}
        >
          {t("cart.continueShopping")}
        </Link>
      </div>

      <EmailPreviewDialog order={order} open={emailOpen} onClose={() => setEmailOpen(false)} />
    </PageContainer>
  );
}
