import { Ban } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Card, Steps } from "@nb/ui";
import type { Order } from "@/entities/order";
import { amountOverLimit, lastEvent, orderProgress } from "../model/order-detail";

/**
 * Where the order is: progress steps while it moves forward, or a clear notice when it was
 * rejected (with the approver's reason) or cancelled.
 */
export function OrderProgress({ order }: { order: Order }) {
  const { t, formatDate, formatMoney } = useI18n();
  const progress = orderProgress(order);

  if (order.status === "rejected") {
    return (
      <Alert
        tone="danger"
        title={t("orders.rejected.title", { name: order.approval.decidedBy ?? t("common.na") })}
      >
        <p className="font-medium text-fg">
          {order.approval.comment || t("orders.rejected.noReason")}
        </p>
        <p className="mt-1">{t("orders.rejected.hint")}</p>
      </Alert>
    );
  }

  if (order.status === "cancelled") {
    const cancelled = lastEvent(order, "cancelled");
    return (
      <Card className="flex items-start gap-3 border-dashed p-4">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-fg-muted"
          aria-hidden="true"
        >
          <Ban className="size-4" />
        </span>
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-fg">{t("orders.cancelled.title")}</p>
          {cancelled && (
            <p className="text-fg-muted">
              {t("orders.cancelled.by", { name: cancelled.by, date: formatDate(cancelled.at) })}
            </p>
          )}
          {cancelled?.note && <p className="mt-1 text-fg">{cancelled.note}</p>}
        </div>
      </Card>
    );
  }

  if (!progress) return null;
  const delivered = lastEvent(order, "delivered");
  const caption =
    order.status === "delivered" && delivered
      ? t("orders.step.deliveredOn", { date: formatDate(delivered.at, "long") })
      : order.estimatedDelivery
        ? t("orders.step.estimated", { date: formatDate(order.estimatedDelivery, "long") })
        : null;
  return (
    <div className="flex flex-col gap-3">
      <Card className="p-4 sm:p-5">
        <h2 className="sr-only">{t("orders.step.label")}</h2>
        <Steps
          steps={progress.steps.map((step) => t(`orders.step.${step}`))}
          current={progress.current}
        />
        {caption && <p className="mt-3 text-sm text-fg-muted">{caption}</p>}
      </Card>
      {order.status === "pending_approval" && order.approval.limit !== null && (
        <Alert tone="warning" title={t("orders.pending.title")}>
          {t("orders.pending.body", {
            over: formatMoney(amountOverLimit(order)),
            limit: formatMoney(order.approval.limit),
          })}
        </Alert>
      )}
    </div>
  );
}
