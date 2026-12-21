import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { STATUS_FILTERS, type StatusFilter } from "../model/quotes";

/** Single-choice status filter shown as pills with counts (toggle buttons). */
export function QuoteStatusFilter({
  value,
  onChange,
  counts,
  total,
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
  counts: Partial<Record<string, number>>;
  total: number;
}) {
  const { t, formatNumber } = useI18n();
  return (
    <div
      role="group"
      aria-label={t("quotes.filterStatus")}
      className="-mx-1 scrollbar-none flex gap-2 overflow-x-auto px-1 py-0.5"
    >
      {STATUS_FILTERS.map((status) => {
        const count = status === "all" ? total : (counts[status] ?? 0);
        if (status !== "all" && status !== value && count === 0) return null;
        const pressed = value === status;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(status)}
            className={cn(
              "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
              pressed
                ? "border-primary bg-primary text-primary-fg shadow-xs"
                : "border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg"
            )}
          >
            {status === "all" ? t("quotes.allStatuses") : t(`quotes.status.${status}`)}
            <span
              className={cn(
                "rounded-full px-1.5 text-xs tabular-nums",
                pressed ? "bg-primary-fg/20" : "bg-surface-2"
              )}
            >
              {formatNumber(count)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
