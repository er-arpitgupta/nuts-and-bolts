import { Ban, Copy, ExternalLink, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useMinuteClock } from "@nb/platform/hooks/useMinuteClock";
import { cn } from "@nb/platform/lib/cn";
import { Button, Card, Progress, Steps, toast } from "@nb/ui";
import type { Order } from "@/entities/order";
import {
  TRACKING_STAGES,
  lastEvent,
  orderProgress,
  receivedAt,
  trackingProgress,
} from "./order-view";

/** Where the order is: journey steps with the delivery estimate, or a cancellation notice. */
export function OrderProgress({ order, className }: { order: Order; className?: string }) {
  const { t, tOr, formatDate } = useI18n();
  if (order.status === "cancelled") {
    const cancelled = lastEvent(order, "cancelled");
    return (
      <Card className={cn("flex items-start gap-3 border-dashed p-4 sm:p-5", className)}>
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
              {t("orders.cancelled.on", { date: formatDate(cancelled.at) })}
            </p>
          )}
          {cancelled?.note && (
            <p className="mt-1 text-fg">
              {t("orders.cancelled.reason", {
                reason: tOr(`orders.cancel.reason.${cancelled.note}`, cancelled.note),
              })}
            </p>
          )}
          <p className="mt-1 text-fg-muted">{t("orders.cancelled.refund")}</p>
        </div>
      </Card>
    );
  }
  const progress = orderProgress(order);
  if (!progress) return null;
  const received = receivedAt(order);
  const pickup = order.fulfilment.method === "click_collect";
  const caption = received
    ? t("orders.step.deliveredOn", { date: formatDate(received, "long") })
    : order.fulfilment.estimatedDelivery
      ? pickup
        ? t("orders.step.readyBy", { date: formatDate(order.fulfilment.estimatedDelivery, "long") })
        : t("orders.step.estimated", {
            date: formatDate(order.fulfilment.estimatedDelivery, "long"),
          })
      : null;
  return (
    <Card className={cn("p-4 sm:p-5", className)}>
      <h2 className="sr-only">{t("orders.step.label")}</h2>
      <Steps
        steps={progress.steps.map((step) => t(`orders.step.${step}`))}
        current={progress.current}
      />
      {caption && <p className="mt-3 text-sm text-fg-muted">{caption}</p>}
    </Card>
  );
}

/** Carrier, tracking number (copy, carrier link) and the simulated parcel progress. */
export function TrackingCard({ order, className }: { order: Order; className?: string }) {
  const { t } = useI18n();
  const now = useMinuteClock();
  if (!order.tracking) return null;
  const { carrier, number, url } = order.tracking;
  const progress = trackingProgress(order, now);
  const stageIndex = progress ? TRACKING_STAGES.indexOf(progress.stage) : -1;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      toast.success(t("orders.tracking.copied"));
    } catch {
      toast.error(t("orders.tracking.copyFailed"));
    }
  };

  return (
    <Card className={cn("p-4 sm:p-5", className)}>
      <div className="flex flex-wrap items-start gap-4">
        <span
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg"
          aria-hidden="true"
        >
          <Truck className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-fg">{t("orders.tracking.title")}</h2>
          <dl className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div>
              <dt className="sr-only">{t("orders.tracking.carrier")}</dt>
              <dd className="font-medium text-fg">{carrier}</dd>
            </div>
            <div className="min-w-0">
              <dt className="sr-only">{t("orders.tracking.number")}</dt>
              <dd className="font-mono break-all text-fg-muted select-all">{number}</dd>
            </div>
          </dl>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button
            variant="secondary"
            size="sm"
            icon={<Copy aria-hidden="true" />}
            onClick={() => void copy()}
            aria-label={t("orders.tracking.copyLabel")}
          >
            {t("orders.tracking.copy")}
          </Button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-primary hover:bg-primary-soft"
          >
            {t("orders.tracking.open", { carrier })}
            <ExternalLink className="size-4" aria-hidden="true" />
            <span className="sr-only">{t("orders.tracking.newTab")}</span>
          </a>
        </div>
      </div>
      {progress && (
        <div className="mt-4">
          <Progress
            value={progress.percent}
            label={t("orders.tracking.progress")}
            tone={progress.stage === "delivered" ? "success" : "primary"}
          />
          <ol className="mt-2 grid grid-cols-5 gap-1 text-center text-[0.6875rem] leading-tight">
            {TRACKING_STAGES.map((stage, index) => (
              <li
                key={stage}
                aria-current={index === stageIndex ? "step" : undefined}
                className={cn(index <= stageIndex ? "font-medium text-fg" : "text-fg-subtle")}
              >
                {t(`orders.tracking.stage.${stage}`)}
              </li>
            ))}
          </ol>
        </div>
      )}
    </Card>
  );
}
