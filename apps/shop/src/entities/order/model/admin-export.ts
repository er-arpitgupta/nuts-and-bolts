import { toCsv } from "@nb/platform/lib/csv";
import type { Order, OrderStatus, PaymentMethod } from "./types";

/** Back-office order list helpers: search text and CSV export. */

/** Text the order search box matches: number, contact, names, products and tracking. */
export const orderSearchText = (order: Order): string =>
  [
    order.number,
    order.email,
    order.phone,
    order.shippingAddress?.name ?? "",
    order.tracking?.number ?? "",
    ...order.lines.flatMap((line) => [line.title, line.sku]),
  ].join(" ");

export const unitCount = (order: Pick<Order, "lines">) =>
  order.lines.reduce((sum, line) => sum + line.quantity, 0);

/** CSV of orders (translated headers and labels come from the caller). */
export function ordersToCsv(
  orders: readonly Order[],
  {
    headers,
    status,
    payment,
  }: {
    headers: readonly [string, string, string, string, string, string, string, string];
    status: (status: OrderStatus) => string;
    payment: (method: PaymentMethod) => string;
  }
): string {
  return toCsv([
    [...headers],
    ...orders.map((order) => [
      order.number,
      order.createdAt.slice(0, 10),
      status(order.status),
      order.shippingAddress?.name ?? "",
      order.email,
      unitCount(order),
      payment(order.payment.method),
      order.totals.total.toFixed(2),
    ]),
  ]);
}
