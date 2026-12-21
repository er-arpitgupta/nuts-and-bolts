import type { Param } from "@nb/platform/hooks/useUrlState";
import { toDateInputValue } from "@nb/platform/lib/date";

/** Filter helpers shared by the back-office lists (date ranges, multi-value URL parameters). */

const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/;

export const isDateInput = (value: string): boolean =>
  DATE_INPUT.test(value) && !Number.isNaN(Date.parse(value));

/** A yyyy-mm-dd value as a local date (`new Date("2026-12-01")` would be UTC midnight). */
export function parseDateInput(value: string): Date {
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

/**
 * Whether an ISO timestamp falls on a local calendar day inside an inclusive yyyy-mm-dd range.
 * Empty or malformed bounds are ignored (open range).
 */
export function inDateRange(iso: string, from: string, to: string): boolean {
  const start = isDateInput(from) ? from : "";
  const end = isDateInput(to) ? to : "";
  if (!start && !end) return true;
  const day = toDateInputValue(new Date(iso));
  if (start && day < start) return false;
  if (end && day > end) return false;
  return true;
}

export const isInvertedRange = (from: string, to: string): boolean =>
  isDateInput(from) && isDateInput(to) && from > to;

export const DATE_PRESETS = ["today", "last7", "last30"] as const;
type DatePreset = (typeof DATE_PRESETS)[number];

/** yyyy-mm-dd bounds of a quick range ending today. */
export function datePresetRange(preset: DatePreset, now: Date): { from: string; to: string } {
  const to = toDateInputValue(now);
  const days = preset === "today" ? 0 : preset === "last7" ? 6 : 29;
  return {
    from: toDateInputValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days)),
    to,
  };
}

/** A comma-separated list in the URL limited to known values (unknown ones are dropped). */
export function listParam<V extends string>(values: readonly V[]): Param<V[]> {
  return {
    defaultValue: [],
    parse: (raw) =>
      (raw ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter((item): item is V => values.includes(item as V)),
    serialize: (value) => (value.length ? value.join(",") : null),
  };
}

/** "orders-2026-12-17.csv" */
export const csvFileName = (prefix: string, now: Date) => `${prefix}-${toDateInputValue(now)}.csv`;
