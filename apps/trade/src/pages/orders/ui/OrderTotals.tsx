import type { ReactNode } from "react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Card, CardBody, CardHeader, Money } from "@nb/ui";
import type { Order } from "@/entities/order";

function Row({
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
        "flex items-baseline justify-between gap-4",
        strong && "border-t border-border pt-3 text-base font-semibold text-fg"
      )}
    >
      <dt className={cn(!strong && "text-fg-muted")}>{label}</dt>
      <dd className="text-end tabular-nums">{children}</dd>
    </div>
  );
}

/** Subtotal, volume savings, shipping, tax and total of an order. */
export function OrderTotals({ order }: { order: Order }) {
  const { t } = useI18n();
  const { totals } = order;
  return (
    <Card>
      <CardHeader
        title={t("orders.totals.title")}
        description={t("common.units", { count: totals.units })}
      />
      <CardBody>
        <dl className="flex flex-col gap-2.5 text-sm">
          <Row label={t("orders.totals.subtotal")}>
            <Money value={totals.subtotal} />
          </Row>
          {totals.tierSavings > 0 && (
            <Row label={t("orders.totals.savings")}>
              <Money value={totals.tierSavings} className="text-success" />
            </Row>
          )}
          <Row label={t("orders.totals.shipping")}>
            {totals.shipping > 0 ? <Money value={totals.shipping} /> : t("common.free")}
          </Row>
          <Row label={t("orders.totals.tax")}>
            {totals.tax > 0 ? <Money value={totals.tax} /> : t("orders.totals.taxExempt")}
          </Row>
          <Row label={t("orders.totals.total")} strong>
            <Money value={totals.total} />
          </Row>
        </dl>
      </CardBody>
    </Card>
  );
}
