import type { Customer } from "@/entities/customer";
import type { Order } from "@/entities/order";
import { countsAsSale } from "@/entities/order/model/sales";

/** A customer with their order history, for the back-office customer list. */
export interface CustomerSummary {
  customer: Customer;
  orders: number;
  /** Total of their orders that count as sales (USD). */
  spent: number;
  lastOrderAt: string | null;
  /** Any marketing channel allowed. */
  marketing: boolean;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export function customerSummaries(
  customers: readonly Customer[],
  orders: readonly Order[]
): CustomerSummary[] {
  const byCustomer = new Map<string, Order[]>();
  for (const order of orders) {
    if (!order.customerId) continue;
    const list = byCustomer.get(order.customerId) ?? [];
    list.push(order);
    byCustomer.set(order.customerId, list);
  }
  return customers.map((customer) => {
    const own = byCustomer.get(customer.id) ?? [];
    const sales = own.filter(countsAsSale);
    return {
      customer,
      orders: own.length,
      spent: round2(sales.reduce((sum, order) => sum + order.totals.total, 0)),
      lastOrderAt: own.reduce<string | null>(
        (latest, order) => (!latest || order.createdAt > latest ? order.createdAt : latest),
        null
      ),
      marketing: customer.marketing.email || customer.marketing.sms || customer.marketing.push,
    };
  });
}

/** Customer accounts (operators excluded) and those created in [from, to). */
export function customerCounts(
  customers: readonly Customer[],
  range: { from: number; to: number }
) {
  const shoppers = customers.filter((customer) => !customer.isOperator);
  return {
    total: shoppers.length,
    created: shoppers.filter((customer) => {
      const time = Date.parse(customer.createdAt);
      return time >= range.from && time < range.to;
    }).length,
  };
}

export const CUSTOMER_SORTERS: Record<
  "name" | "orders" | "spent" | "last",
  (a: CustomerSummary, b: CustomerSummary) => number
> = {
  name: (a, b) => a.customer.name.localeCompare(b.customer.name),
  orders: (a, b) => a.orders - b.orders,
  spent: (a, b) => a.spent - b.spent,
  last: (a, b) => (a.lastOrderAt ?? "").localeCompare(b.lastOrderAt ?? ""),
};
