import type { MessageKey } from "@nb/platform/i18n";
import type { Param } from "@nb/platform/hooks/useUrlState";
import { toDateInputValue } from "@nb/platform/lib/date";
import { ORDER_STATUSES, ordersToCsv, type Order, type OrderStatus } from "@/entities/order";

/** Pure helpers for the order lists (account orders and the store operator's fulfilment list). */

export const ORDER_SCOPES = ["mine", "company"] as const;
export type OrderListScope = (typeof ORDER_SCOPES)[number];

/** Statuses the store operator still has to act on. */
export const TO_FULFIL: OrderStatus[] = ["processing", "shipped"];

/** Text matched by the search box: number, PO, buyer, product titles, SKUs and quote numbers. */
export const orderSearchText = (order: Order): string =>
  [
    order.number,
    order.poNumber,
    order.buyerName,
    order.buyerEmail,
    ...order.lines.flatMap((line) => [line.title, line.sku, line.quoteNumber ?? ""]),
  ].join(" ");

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

/** True when both bounds are set and the start is after the end. */
export const isInvertedRange = (from: string, to: string): boolean =>
  isDateInput(from) && isDateInput(to) && from > to;

type DatePreset = "last30" | "last90" | "thisYear";
export const DATE_PRESETS: DatePreset[] = ["last30", "last90", "thisYear"];

/** yyyy-mm-dd bounds for a quick date range, ending today. */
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

interface OrderFilterQuery {
  status: string[];
  from: string;
  to: string;
}

export function matchesOrderFilters(order: Order, query: OrderFilterQuery): boolean {
  if (query.status.length && !query.status.includes(order.status)) return false;
  return inDateRange(order.createdAt, query.from, query.to);
}

export const ORDER_SORTERS: Record<
  "date" | "number" | "total" | "status",
  (a: Order, b: Order) => number
> = {
  date: (a, b) => a.createdAt.localeCompare(b.createdAt),
  number: (a, b) => a.number.localeCompare(b.number),
  total: (a, b) => a.totals.total - b.totals.total,
  status: (a, b) => ORDER_STATUSES.indexOf(a.status) - ORDER_STATUSES.indexOf(b.status),
};

/**
 * A list URL parameter with a non-empty default (e.g. "to fulfil" statuses). The default is
 * omitted from the URL; an explicitly empty selection is stored as "all".
 */
export function listParamWithDefault(defaults: readonly string[]): Param<string[]> {
  const fallback = [...defaults];
  const isDefault = (value: readonly string[]) =>
    value.length === fallback.length && value.every((item) => fallback.includes(item));
  return {
    defaultValue: fallback,
    parse(raw) {
      if (raw === null) return [...fallback];
      if (raw === "all") return [];
      return raw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    },
    serialize: (value) => (isDefault(value) ? null : value.length ? value.join(",") : "all"),
  };
}

export const sameSelection = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((item) => b.includes(item));

const CSV_HEADER_KEYS = [
  "orders.csv.number",
  "orders.csv.date",
  "orders.csv.status",
  "orders.csv.buyer",
  "orders.csv.po",
  "orders.csv.units",
  "orders.csv.total",
] as const satisfies readonly MessageKey[];

type Translate = (key: MessageKey) => string;

/** Translated header row for `ordersToCsv` (same column order). */
export const orderCsvHeaders = (t: Translate) =>
  CSV_HEADER_KEYS.map((key) => t(key)) as [string, string, string, string, string, string, string];

/** CSV of orders with translated headers and status labels. */
export const exportOrdersCsv = (orders: readonly Order[], t: Translate): string =>
  ordersToCsv(orders, orderCsvHeaders(t), (status) => t(`orders.status.${status}`));

/** "orders-2026-12-16.csv" */
export const csvFileName = (prefix: string, now: Date): string =>
  `${prefix}-${toDateInputValue(now)}.csv`;
