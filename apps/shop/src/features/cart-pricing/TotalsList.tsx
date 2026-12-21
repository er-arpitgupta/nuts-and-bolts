import type { ReactNode } from "react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { TAX_RATE, type CartTotals } from "@/entities/cart";
import type { FulfilmentMethod } from "@/entities/order";

function Row({
  label,
  value,
  tone,
  hint,
}: {
  label: ReactNode;
  value: ReactNode;
  tone?: "success";
  hint?: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="min-w-0 text-fg-muted">
        {label}
        {hint && <span className="block text-xs text-fg-subtle">{hint}</span>}
      </dt>
      <dd
        className={cn(
          "shrink-0 font-medium tabular-nums",
          tone === "success" ? "text-success" : "text-fg"
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/**
 * Totals of the cart or checkout: subtotal, savings, discounts, delivery (and fee), gift wrap,
 * tax, points, gift cards and the total. The total is announced when it changes.
 */
export function TotalsList({
  totals,
  savings = 0,
  method = "standard",
  deliveryHint,
  totalLabel,
  className,
}: {
  totals: CartTotals;
  savings?: number;
  /** Delivery method whose label is shown ("Standard delivery"). */
  method?: FulfilmentMethod;
  deliveryHint?: ReactNode;
  totalLabel?: ReactNode;
  className?: string;
}) {
  const { t, formatMoney, formatPercent } = useI18n();
  const { breakdown } = totals;
  return (
    <dl className={cn("flex flex-col gap-2.5 text-sm", className)}>
      <Row
        label={t("cart.summary.subtotal", { count: breakdown.units })}
        value={formatMoney(totals.subtotal)}
      />
      {savings > 0 && (
        <Row label={t("cart.summary.savings")} value={`−${formatMoney(savings)}`} tone="success" />
      )}
      {totals.discount > 0 && (
        <Row
          label={t("cart.summary.discount")}
          value={`−${formatMoney(totals.discount)}`}
          tone="success"
        />
      )}
      <Row
        label={t(`orders.fulfilment.${method}`)}
        hint={deliveryHint}
        value={breakdown.delivery > 0 ? formatMoney(breakdown.delivery) : t("common.free")}
        tone={breakdown.delivery > 0 ? undefined : "success"}
      />
      {breakdown.codFee > 0 && (
        <Row label={t("payments.cod.fee")} value={formatMoney(breakdown.codFee)} />
      )}
      {totals.giftWrap > 0 && (
        <Row
          label={t("cart.summary.giftWrap", { count: breakdown.wrappedLines })}
          value={formatMoney(totals.giftWrap)}
        />
      )}
      <Row
        label={t("cart.summary.tax", { rate: formatPercent(TAX_RATE, 2) })}
        value={formatMoney(totals.tax)}
      />
      {totals.points > 0 && (
        <Row
          label={t("payments.points.applied", { points: breakdown.pointsRedeemed })}
          value={`−${formatMoney(totals.points)}`}
          tone="success"
        />
      )}
      {breakdown.giftCards
        .filter((card) => card.amount > 0)
        .map((card) => (
          <Row
            key={card.code}
            label={t("payments.giftCard.applied", { code: `•••• ${card.code.slice(-4)}` })}
            value={`−${formatMoney(card.amount)}`}
            tone="success"
          />
        ))}
      <div
        className="mt-1 flex items-baseline justify-between gap-4 border-t border-border pt-3"
        aria-live="polite"
        aria-atomic="true"
      >
        <dt className="text-base font-semibold text-fg">{totalLabel ?? t("cart.summary.total")}</dt>
        <dd className="text-xl font-semibold tracking-tight text-fg tabular-nums">
          {formatMoney(totals.total)}
        </dd>
      </div>
    </dl>
  );
}
