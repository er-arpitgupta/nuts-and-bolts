import { toDateInputValue } from "@nb/platform/lib/date";
import { countsAsSale } from "./sales";
import type { Order, ReturnRequest } from "./types";

/** Sales reporting for the back-office dashboard (all amounts in USD). */

const DAY = 86_400_000;
const round2 = (value: number) => Math.round(value * 100) / 100;

/** [from, to) in epoch ms. */
interface TimeRange {
  from: number;
  to: number;
}

const startOfDay = (time: number) => {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};

/** The last `days` calendar days up to the end of today, and the same length just before. */
export function reportPeriods(
  days: number,
  now: number
): { current: TimeRange; previous: TimeRange } {
  const to = startOfDay(now) + DAY;
  const from = startOfDay(now) - (days - 1) * DAY;
  return { current: { from, to }, previous: { from: from - days * DAY, to: from } };
}

const within = (iso: string, range: TimeRange) => {
  const time = Date.parse(iso);
  return time >= range.from && time < range.to;
};

interface SalesKpis {
  revenue: number;
  orders: number;
  averageOrderValue: number;
  units: number;
  /** Share (0–1) of the period's orders with a return (rejected returns don't count). */
  returnRate: number;
  /** Distinct buyers (accounts and guest e-mails). */
  customers: number;
}

export function salesKpis(
  orders: readonly Order[],
  returns: readonly ReturnRequest[],
  range: TimeRange
): SalesKpis {
  const sales = orders.filter((order) => countsAsSale(order) && within(order.createdAt, range));
  const revenue = round2(sales.reduce((sum, order) => sum + order.totals.total, 0));
  const numbers = new Set(sales.map((order) => order.number));
  const returned = new Set(
    returns
      .filter((request) => request.status !== "rejected" && numbers.has(request.orderNumber))
      .map((request) => request.orderNumber)
  );
  return {
    revenue,
    orders: sales.length,
    averageOrderValue: sales.length ? round2(revenue / sales.length) : 0,
    units: sales.reduce(
      (sum, order) => sum + order.lines.reduce((lines, line) => lines + line.quantity, 0),
      0
    ),
    returnRate: sales.length ? returned.size / sales.length : 0,
    customers: new Set(sales.map((order) => order.customerId ?? order.email.toLowerCase())).size,
  };
}

/** Relative change from `previous` to `current` (0.12 = +12%), null without a baseline. */
export const percentChange = (current: number, previous: number): number | null =>
  previous ? (current - previous) / previous : null;

interface DailySales {
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  date: Date;
  revenue: number;
  orders: number;
}

/** Revenue and order count per calendar day for the last `days` days (oldest first). */
export function salesByDay(orders: readonly Order[], days: number, now: number): DailySales[] {
  const series = Array.from({ length: days }, (_, index) => {
    const date = new Date(startOfDay(now) - (days - 1 - index) * DAY);
    return { day: toDateInputValue(date), date, revenue: 0, orders: 0 };
  });
  const byDay = new Map(series.map((entry) => [entry.day, entry]));
  for (const order of orders) {
    if (!countsAsSale(order)) continue;
    const entry = byDay.get(toDateInputValue(new Date(order.createdAt)));
    if (!entry) continue;
    entry.revenue = round2(entry.revenue + order.totals.total);
    entry.orders += 1;
  }
  return series;
}

interface ProductSales {
  productId: number;
  title: string;
  thumbnail: string;
  category: string;
  units: number;
  revenue: number;
}

/** Best-selling products of the period by revenue (free gifts excluded). */
export function topProducts(orders: readonly Order[], range: TimeRange, limit = 5): ProductSales[] {
  const totals = new Map<number, ProductSales>();
  for (const order of orders) {
    if (!countsAsSale(order) || !within(order.createdAt, range)) continue;
    for (const line of order.lines) {
      if (line.gift) continue;
      const entry = totals.get(line.productId) ?? {
        productId: line.productId,
        title: line.title,
        thumbnail: line.thumbnail,
        category: line.category,
        units: 0,
        revenue: 0,
      };
      entry.units += line.quantity;
      entry.revenue = round2(entry.revenue + line.unitPrice * line.quantity);
      totals.set(line.productId, entry);
    }
  }
  return [...totals.values()]
    .sort((a, b) => b.revenue - a.revenue || b.units - a.units || a.productId - b.productId)
    .slice(0, limit);
}

/** Newest orders first. */
export const latestOrders = (orders: readonly Order[], limit = 5) =>
  [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
