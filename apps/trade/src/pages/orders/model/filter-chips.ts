import type { I18n } from "@nb/platform/i18n";
import { isDateInput, parseDateInput } from "./orders-list";

export interface ActiveFilter {
  id: string;
  label: string;
  onRemove: () => void;
}

/** Chip for a from/to date range ("From 1 Dec", "Until 31 Dec" or "1 Dec – 31 Dec"). */
export function dateRangeChip(
  { t, formatDate }: Pick<I18n, "t" | "formatDate">,
  from: string,
  to: string,
  onRemove: () => void
): ActiveFilter[] {
  const start = isDateInput(from) ? formatDate(parseDateInput(from)) : "";
  const end = isDateInput(to) ? formatDate(parseDateInput(to)) : "";
  if (!start && !end) return [];
  const label =
    start && end
      ? t("orders.filter.chipRange", { from: start, to: end })
      : start
        ? t("orders.filter.chipFrom", { date: start })
        : t("orders.filter.chipTo", { date: end });
  return [{ id: "date", label, onRemove }];
}

/** One chip per selected value of a multi-select filter. */
export const selectionChips = (
  prefix: string,
  selected: readonly string[],
  labelOf: (value: string) => string,
  onChange: (next: string[]) => void
): ActiveFilter[] =>
  selected.map((value) => ({
    id: `${prefix}-${value}`,
    label: labelOf(value),
    onRemove: () => onChange(selected.filter((item) => item !== value)),
  }));
