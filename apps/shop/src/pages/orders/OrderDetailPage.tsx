import { useState } from "react";
import { Link, useParams } from "react-router";
import { MessageSquareText, PackageX, RotateCcw, ShoppingCart, XCircle } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { useMinuteClock } from "@nb/platform/hooks/useMinuteClock";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import { slugify } from "@nb/platform/lib/slug";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  buttonVariants,
  toast,
} from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import { useCustomerReturns, useOrder, type Order, type OrderLine } from "@/entities/order";
import { productPath, useCatalog } from "@/entities/product";
import { buyAgain } from "@/features/order-actions/order-actions";
import { ReceiptActions } from "@/features/order-receipt/ReceiptActions";
import { FulfilmentSummary } from "@/widgets/order-details/FulfilmentSummary";
import { OrderLinesList } from "@/widgets/order-details/OrderLinesList";
import {
  OrderStatusBadge,
  OrderTotalsList,
  PaymentSummary,
} from "@/widgets/order-details/OrderParts";
import { OrderProgress, TrackingCard } from "@/widgets/order-details/OrderProgress";
import { OrderTimeline } from "@/widgets/order-details/OrderTimeline";
import {
  canCancel,
  canReturn,
  receivedAt,
  returnDeadline,
  returnedUnits,
} from "@/widgets/order-details/order-view";
import { CancelOrderDialog } from "./ui/CancelOrderDialog";

const REVIEWABLE: readonly Order["status"][] = [
  "delivered",
  "collected",
  "partially_returned",
  "returned",
];

export default function OrderDetailPage() {
  const { t, formatDate } = useI18n();
  const { orderNumber } = useParams();
  usePageMeta({ title: t("orders.detail.title", { number: orderNumber ?? "" }), noIndex: true });
  const customer = useCurrentCustomer()!;
  const order = useOrder(orderNumber);
  const returns = useCustomerReturns(customer.id);
  const { byId } = useCatalog();
  const bump = useUiStore((state) => state.bumpCart);
  const now = useMinuteClock();
  const [cancelling, setCancelling] = useState(false);

  if (!order || order.customerId !== customer.id)
    return (
      <EmptyState
        titleAs="h1"
        icon={<PackageX />}
        title={t("orders.detail.notFoundTitle")}
        description={t("orders.detail.notFoundBody")}
        action={
          <Link to="/account/orders" className={buttonVariants({})}>
            {t("orders.detail.back")}
          </Link>
        }
      />
    );

  const deadline = returnDeadline(order);
  const returnable = canReturn(order, now);
  const reviewable = REVIEWABLE.includes(order.status) && Boolean(receivedAt(order));

  const reorder = () => {
    const added = buyAgain(order, byId);
    if (!added) {
      toast.error(t("orders.actions.buyAgainNone"));
      return;
    }
    bump();
    toast.success(t("orders.actions.buyAgainDone", { count: added }), {
      action: { label: t("cart.viewCart"), onClick: openCart },
    });
  };

  const lineActions = (line: OrderLine) =>
    reviewable && !line.gift ? (
      <Link
        to={`${productPath({ id: line.productId, slug: slugify(line.title) })}#reviews`}
        className={buttonVariants({ variant: "ghost", size: "sm" })}
        aria-label={t("orders.actions.reviewNamed", { name: line.title })}
      >
        <MessageSquareText aria-hidden="true" />
        {t("orders.actions.review")}
      </Link>
    ) : null;

  return (
    <>
      <PageHeader
        title={t("orders.detail.title", { number: order.number })}
        description={t("orders.detail.placed", { date: formatDate(order.createdAt, "long") })}
        back={{ to: "/account/orders", label: t("orders.detail.back") }}
        badge={<OrderStatusBadge status={order.status} />}
        actions={
          <div
            role="group"
            aria-label={t("orders.actions.label")}
            className="flex flex-wrap gap-2 print:hidden"
          >
            <Button icon={<ShoppingCart aria-hidden="true" />} onClick={reorder}>
              {t("orders.actions.buyAgain")}
            </Button>
            {returnable && (
              <Link
                to={`/account/returns/new/${order.number}`}
                className={buttonVariants({ variant: "secondary" })}
              >
                <RotateCcw aria-hidden="true" />
                {t("orders.actions.return")}
              </Link>
            )}
            {canCancel(order) && (
              <Button
                variant="ghost"
                icon={<XCircle aria-hidden="true" />}
                className="text-danger hover:bg-danger-soft hover:text-danger"
                onClick={() => setCancelling(true)}
              >
                {t("orders.actions.cancel")}
              </Button>
            )}
          </div>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <OrderProgress order={order} />
          <TrackingCard order={order} />
          <Card>
            <CardHeader title={t("orders.detail.items")} />
            <CardBody className="pt-2">
              <OrderLinesList
                lines={order.lines}
                actions={lineActions}
                returned={(line) => returnedUnits(order, returns, line)}
              />
              {deadline && (
                <p className="mt-2 text-sm text-fg-muted">
                  {returnable
                    ? t("orders.actions.returnUntil", { date: formatDate(deadline, "long") })
                    : t("orders.actions.returnClosed", { date: formatDate(deadline, "long") })}
                </p>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={t("orders.detail.history")} />
            <CardBody>
              <OrderTimeline order={order} />
            </CardBody>
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader title={t("orders.detail.summary")} />
            <CardBody>
              <OrderTotalsList order={order} />
              {order.promotions.some((promotion) => promotion.code) && (
                <p className="mt-3 text-xs text-fg-muted">
                  {t("orders.detail.codes", {
                    codes: order.promotions
                      .flatMap((promotion) => (promotion.code ? [promotion.code] : []))
                      .join(", "),
                  })}
                </p>
              )}
              <ReceiptActions order={order} size="sm" className="mt-4" />
            </CardBody>
          </Card>
          <Card>
            <CardHeader
              title={
                order.fulfilment.method === "click_collect"
                  ? t("orders.detail.pickup")
                  : t("orders.detail.delivery")
              }
            />
            <CardBody>
              <FulfilmentSummary order={order} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={t("orders.detail.payment")} />
            <CardBody>
              <PaymentSummary order={order} />
            </CardBody>
          </Card>
          {order.giftMessage && (
            <Card>
              <CardHeader title={t("orders.detail.giftMessage")} />
              <CardBody>
                <p className="text-sm text-fg-muted italic">“{order.giftMessage}”</p>
              </CardBody>
            </Card>
          )}
          <p className="text-sm text-fg-muted">
            <Trans
              k="orders.detail.help"
              tags={{
                contact: (children) => (
                  <Link to="/contact" className="font-medium text-primary hover:underline">
                    {children}
                  </Link>
                ),
              }}
            />
          </p>
        </div>
      </div>
      <CancelOrderDialog order={order} open={cancelling} onClose={() => setCancelling(false)} />
    </>
  );
}
