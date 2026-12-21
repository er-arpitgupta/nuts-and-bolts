import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";

/** Line price with the reference price struck through when it is reduced. */
export function LinePrice({
  amount,
  compareAt = null,
  className,
}: {
  amount: number;
  compareAt?: number | null;
  className?: string;
}) {
  const { t, formatMoney } = useI18n();
  if (!compareAt || compareAt <= amount)
    return (
      <span className={cn("font-semibold text-fg tabular-nums", className)}>
        {formatMoney(amount)}
      </span>
    );
  return (
    <span className={cn("inline-flex flex-wrap items-baseline justify-end gap-x-1.5", className)}>
      <span className="font-semibold text-danger tabular-nums">
        <span className="sr-only">{t("card.now", { price: formatMoney(amount) })}</span>
        <span aria-hidden="true">{formatMoney(amount)}</span>
      </span>
      <s className="text-xs text-fg-subtle tabular-nums">
        <span className="sr-only">{t("card.was", { price: formatMoney(compareAt) })}</span>
        <span aria-hidden="true">{formatMoney(compareAt)}</span>
      </s>
    </span>
  );
}
