import { Copy, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Card, toast } from "@nb/ui";
import type { Order } from "@/entities/order";

/** Carrier and tracking number of a shipped order, with a copy button. */
export function TrackingCard({ order }: { order: Order }) {
  const { t, formatDate } = useI18n();
  if (!order.tracking) return null;
  const { carrier, number } = order.tracking;
  const shipped = [...order.events].reverse().find((event) => event.type === "shipped");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      toast.success(t("orders.tracking.copied"));
    } catch {
      toast.error(t("orders.tracking.copyFailed"));
    }
  };

  return (
    <Card className="flex flex-wrap items-center gap-4 p-4 sm:p-5 print:shadow-none">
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
          {shipped && (
            <div>
              <dt className="sr-only">{t("orders.step.shipped")}</dt>
              <dd className="text-fg-subtle">
                <time dateTime={shipped.at}>{formatDate(shipped.at)}</time>
              </dd>
            </div>
          )}
        </dl>
      </div>
      <Button
        variant="secondary"
        size="sm"
        icon={<Copy />}
        onClick={() => void copy()}
        className="print:hidden"
      >
        {t("orders.tracking.copy")}
      </Button>
    </Card>
  );
}
