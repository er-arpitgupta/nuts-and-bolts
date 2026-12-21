import { toDateInputValue } from "@nb/platform/lib/date";
import { ORDER_STATUSES, type Order } from "@/entities/order";

/** Pure helpers of the account order list: search text, URL filters, quick date ranges, sorting. */

export const orderSearchText = (order: Order): string =>
  [
    order.number,
    ...order.lines.flatMap((line) => [line.title, line.sku, line.variantLabel ?? ""]),
  ].join(" ");

const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/;
export const isDateInput = (value: string) =>
  DATE_INPUT.test(value) && !Number.isNaN(Date.parse(value));

/** Whether a timestamp falls on a local day within an inclusive yyyy-mm-dd range (open ends). */
export function inDateRange(iso: string, from: string, to: string): boolean {
  const start = isDateInput(from) ? from : "";
  const end = isDateInput(to) ? to : "";
  if (!start && !end) return true;
  const day = toDateInputValue(new Date(iso));
  return (!start || day >= start) && (!end || day <= end);
}

export const isInvertedRange = (from: string, to: string) =>
  isDateInput(from) && isDateInput(to) && from > to;

export const DATE_PRESETS = ["last30", "last90", "thisYear"] as const;
type DatePreset = (typeof DATE_PRESETS)[number];

export function datePresetRange(preset: DatePreset, now: Date): { from: string; to: string } {
  const to = toDateInputValue(now);
  if (preset === "thisYear")
    return { from: toDateInputValue(new Date(now.getFullYear(), 0, 1)), to };
  const days = preset === "last30" ? 29 : 89;
  return {
    from: toDateInputValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days)),
    to,
  };
}

export const matchesOrderFilters = (
  order: Order,
  { status, from, to }: { status: string[]; from: string; to: string }
) => (!status.length || status.includes(order.status)) && inDateRange(order.createdAt, from, to);

export const ORDER_SORTS = ["newest", "oldest", "totalHigh", "totalLow"] as const;
export type OrderSort = (typeof ORDER_SORTS)[number];

/** Sorts for the "sort by" menu (`useDataList` sorts ascending; the direction is part of the id). */
export const ORDER_SORTERS: Record<OrderSort, (a: Order, b: Order) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  totalHigh: (a, b) => b.totals.total - a.totals.total,
  totalLow: (a, b) => a.totals.total - b.totals.total,
};

export const statusCounts = (orders: readonly Order[]) => {
  const counts = new Map<string, number>(ORDER_STATUSES.map((status) => [status, 0]));
  for (const order of orders) counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
  return counts;
};
