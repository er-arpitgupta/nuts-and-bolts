import type { ReactNode } from "react";
import { CreditCard, Gift, Star } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Badge, type Tone } from "@nb/ui";
import type { Order, OrderStatus } from "@/entities/order";
import { receiptTotals } from "@/features/order-receipt/totals-rows";

const STATUS_TONE: Record<OrderStatus, Tone> = {
  pending_payment: "warning",
  confirmed: "info",
  processing: "info",
  shipped: "primary",
  out_for_delivery: "primary",
  delivered: "success",
  ready_for_pickup: "accent",
  collected: "success",
  cancelled: "neutral",
  returned: "neutral",
  partially_returned: "warning",
};

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <Badge tone={STATUS_TONE[status]} dot className={className}>
      {t(`orders.status.${status}`)}
    </Badge>
  );
}

/** Subtotal, discounts, delivery, fees, tax, tenders and the total charged. */
export function OrderTotalsList({ order, className }: { order: Order; className?: string }) {
  const i18n = useI18n();
  const { t, formatMoney } = i18n;
  const rows = receiptTotals(order, i18n);
  return (
    <dl className={cn("flex flex-col gap-2 text-sm", className)}>
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-4">
          <dt className="text-fg-muted">{row.label}</dt>
          <dd className="font-medium text-fg tabular-nums">{row.value}</dd>
        </div>
      ))}
      <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-border pt-3">
        <dt className="text-base font-semibold text-fg">{t("orders.totals.total")}</dt>
        <dd className="text-lg font-semibold text-fg tabular-nums">
          {formatMoney(order.totals.total)}
        </dd>
      </div>
    </dl>
  );
}

function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-fg-subtle [&_svg]:size-4" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  );
}

/** How the order was paid: method, instalments, status, gift cards and points. */
export function PaymentSummary({ order }: { order: Order }) {
  const { t, formatMoney, formatNumber } = useI18n();
  const { payment } = order;
  return (
    <ul className="flex flex-col gap-2.5 text-sm">
      <Row icon={<CreditCard />}>
        <span className="block font-medium text-fg">
          {payment.detail ?? t(`payments.method.${payment.method}`)}
        </span>
        <span className="block text-fg-muted">
          {t(`orders.payment.${payment.status}`)}
          {payment.instalments > 1 && (
            <> · {t("orders.detail.instalments", { count: payment.instalments })}</>
          )}
        </span>
      </Row>
      {order.totals.giftCards > 0 && (
        <Row icon={<Gift />}>
          {t("orders.totals.giftCards")}: {formatMoney(order.totals.giftCards)}
        </Row>
      )}
      {order.pointsRedeemed > 0 && (
        <Row icon={<Star />}>
          {t("orders.detail.pointsRedeemed", { points: formatNumber(order.pointsRedeemed) })}
        </Row>
      )}
      {order.pointsEarned > 0 && (
        <Row icon={<Star />}>
          <span className="font-medium text-success">
            {t("orders.detail.pointsEarned", { points: formatNumber(order.pointsEarned) })}
          </span>
        </Row>
      )}
    </ul>
  );
}
