import { describe, expect, it } from "vitest";
import { newCustomerRecord } from "@/entities/customer";
import type { Order } from "@/entities/order";
import { CUSTOMER_SORTERS, customerCounts, customerSummaries } from "./customers";
import {
  csvFileName,
  datePresetRange,
  inDateRange,
  isInvertedRange,
  listParam,
  parseDateInput,
} from "./filters";

describe("admin filters", () => {
  it("matches local calendar days in inclusive ranges", () => {
    const iso = new Date(2026, 11, 10, 23, 30).toISOString();
    expect(inDateRange(iso, "2026-12-10", "2026-12-10")).toBe(true);
    expect(inDateRange(iso, "2026-12-11", "")).toBe(false);
    expect(inDateRange(iso, "", "2026-12-09")).toBe(false);
    expect(inDateRange(iso, "garbage", "")).toBe(true);
    expect(isInvertedRange("2026-12-10", "2026-12-01")).toBe(true);
    expect(isInvertedRange("2026-12-01", "")).toBe(false);
    expect(parseDateInput("2026-02-03").getDate()).toBe(3);
  });

  it("builds quick ranges ending today", () => {
    const now = new Date(2026, 11, 17);
    expect(datePresetRange("today", now)).toEqual({ from: "2026-12-17", to: "2026-12-17" });
    expect(datePresetRange("last7", now)).toEqual({ from: "2026-12-11", to: "2026-12-17" });
    expect(datePresetRange("last30", now)).toEqual({ from: "2026-11-18", to: "2026-12-17" });
    expect(csvFileName("orders", now)).toBe("orders-2026-12-17.csv");
  });

  it("keeps only known values in list parameters", () => {
    const param = listParam(["a", "b"] as const);
    expect(param.parse("a,x, b")).toEqual(["a", "b"]);
    expect(param.parse(null)).toEqual([]);
    expect(param.serialize(["a", "b"])).toBe("a,b");
    expect(param.serialize([])).toBeNull();
  });
});

describe("customer summaries", () => {
  const now = new Date("2026-12-17T10:00:00.000Z");
  const emma = newCustomerRecord(
    {
      name: "Emma",
      email: "emma@example.com",
      marketing: { email: true, sms: false, push: false },
    },
    now
  );
  const liam = newCustomerRecord(
    { name: "Liam", email: "liam@example.com", createdAt: "2026-01-01T00:00:00.000Z" },
    now
  );
  const operator = newCustomerRecord(
    { name: "Olivia", email: "ops@example.com", isOperator: true },
    now
  );
  const order = (
    customerId: string | null,
    total: number,
    createdAt: string,
    status = "delivered"
  ) => ({ customerId, totals: { total }, createdAt, status }) as Order;

  it("totals orders and spend per customer", () => {
    const rows = customerSummaries(
      [emma, liam],
      [
        order(emma.id, 100, "2026-12-01T00:00:00.000Z"),
        order(emma.id, 50.5, "2026-12-10T00:00:00.000Z"),
        order(emma.id, 30, "2026-12-12T00:00:00.000Z", "cancelled"),
        order(null, 10, "2026-12-12T00:00:00.000Z"),
      ]
    );
    expect(rows[0]).toMatchObject({
      orders: 3,
      spent: 150.5,
      lastOrderAt: "2026-12-12T00:00:00.000Z",
      marketing: true,
    });
    expect(rows[1]).toMatchObject({ orders: 0, spent: 0, lastOrderAt: null, marketing: false });
    expect([...rows].sort(CUSTOMER_SORTERS.spent).map((row) => row.customer.name)).toEqual([
      "Liam",
      "Emma",
    ]);
    expect([...rows].sort(CUSTOMER_SORTERS.name).map((row) => row.customer.name)).toEqual([
      "Emma",
      "Liam",
    ]);
    expect([...rows].sort(CUSTOMER_SORTERS.orders)[0]!.customer.name).toBe("Liam");
    expect([...rows].sort(CUSTOMER_SORTERS.last)[0]!.customer.name).toBe("Liam");
  });

  it("counts shoppers and new accounts in a period", () => {
    const range = {
      from: Date.parse("2026-12-01T00:00:00.000Z"),
      to: Date.parse("2026-12-31T00:00:00.000Z"),
    };
    expect(customerCounts([emma, liam, operator], range)).toEqual({ total: 2, created: 1 });
  });
});
