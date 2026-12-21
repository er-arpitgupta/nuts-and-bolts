import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { instalmentPlan } from "./payment-rules";

/** Pay-in-4 schedule: today and every two weeks after. */
export function BnplSchedule({
  total,
  start,
  provider,
  className,
}: {
  total: number;
  start: Date;
  provider: string;
  className?: string;
}) {
  const { t, formatMoney, formatDate } = useI18n();
  const plan = instalmentPlan(total, start);
  return (
    <div className={cn("rounded-xl border border-border bg-surface-2/50 p-4", className)}>
      <p className="text-sm font-semibold text-fg">
        {t("payments.bnpl.schedule", {
          count: plan.length,
          amount: formatMoney(plan[plan.length - 1]!.amount),
        })}
      </p>
      <ol aria-label={t("payments.bnpl.scheduleLabel")} className="mt-3 grid grid-cols-4 gap-2">
        {plan.map((instalment, index) => (
          <li key={instalment.number} className="flex flex-col items-center gap-1 text-center">
            <span
              className={cn(
                "grid size-9 place-items-center rounded-full text-xs font-semibold tabular-nums",
                index === 0 ? "bg-primary text-primary-fg" : "bg-surface-3 text-fg-muted"
              )}
              aria-hidden="true"
            >
              {instalment.number}
            </span>
            <span className="text-sm font-medium text-fg tabular-nums">
              {formatMoney(instalment.amount)}
            </span>
            <span className="text-xs text-fg-muted">
              <span className="sr-only">
                {t("payments.bnpl.instalment", { number: instalment.number })}:{" "}
              </span>
              {index === 0 ? t("payments.bnpl.today") : formatDate(instalment.due, "medium")}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-fg-subtle">{t("payments.bnpl.terms", { provider })}</p>
    </div>
  );
}
