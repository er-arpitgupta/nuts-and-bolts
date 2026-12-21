import { fromCents, toCents } from "@nb/platform/lib/money";
import { outstandingBalance, type Invoice } from "@/entities/invoice/model/invoice";
import type { Company } from "@/entities/user/model/types";
import type { Order } from "./types";

/**
 * Credit available for "on account" orders: the company's credit limit minus unpaid invoices and
 * minus orders on account that are waiting for approval (they will be invoiced when approved).
 */
export function availableCredit(
  company: Company | null,
  invoices: readonly Invoice[],
  orders: readonly Order[],
  now = new Date()
): { limit: number; outstanding: number; reserved: number; available: number } {
  if (!company) return { limit: 0, outstanding: 0, reserved: 0, available: 0 };
  const outstanding = outstandingBalance(invoices, company.id, now);
  const reserved = fromCents(
    orders
      .filter(
        (order) =>
          order.companyId === company.id &&
          order.status === "pending_approval" &&
          order.paymentMethod === "account"
      )
      .reduce((total, order) => total + toCents(order.totals.total), 0)
  );
  return {
    limit: company.creditLimit,
    outstanding,
    reserved,
    available: Math.max(
      fromCents(toCents(company.creditLimit) - toCents(outstanding) - toCents(reserved)),
      0
    ),
  };
}
