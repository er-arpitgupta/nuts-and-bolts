import { describe, expect, it } from "vitest";
import type { Order } from "@/entities/order";
import {
  ORDER_SORTERS,
  datePresetRange,
  inDateRange,
  isDateInput,
  isInvertedRange,
  matchesOrderFilters,
  orderSearchText,
  statusCounts,
} from "./orders-list";

const local = (year: number, month: number, day: number, hour = 12) =>
  new Date(year, month - 1, day, hour).toISOString();

const order = (number: string, fields: Partial<Order> = {}) =>
  ({
    number,
    status: "delivered",
    createdAt: local(2026, 12, 17),
    totals: { total: 50 },
    lines: [{ title: "Plaid Shirt", sku: "SKU-85", variantLabel: "Navy / M" }],
    ...fields,
  }) as Order;

describe("order list filters", () => {
  it("filters by local day with open-ended ranges and ignores malformed dates", () => {
    const iso = local(2026, 12, 17, 23);
    expect(inDateRange(iso, "", "")).toBe(true);
    expect(inDateRange(iso, "2026-12-17", "2026-12-17")).toBe(true);
    expect(inDateRange(iso, "2026-12-18", "")).toBe(false);
    expect(inDateRange(iso, "", "2026-12-16")).toBe(false);
    expect(inDateRange(iso, "yesterday", "2026-13-45")).toBe(true);
    expect(isDateInput("2026-02-30x")).toBe(false);
    expect(isInvertedRange("2026-12-18", "2026-12-17")).toBe(true);
    expect(isInvertedRange("2026-12-17", "")).toBe(false);
  });

  it("offers quick ranges ending today", () => {
    const now = new Date(2026, 11, 17, 9);
    expect(datePresetRange("last30", now)).toEqual({ from: "2026-11-18", to: "2026-12-17" });
    expect(datePresetRange("last90", now)).toEqual({ from: "2026-09-19", to: "2026-12-17" });
    expect(datePresetRange("thisYear", now)).toEqual({ from: "2026-01-01", to: "2026-12-17" });
  });

  it("matches statuses and dates, searches numbers and items, sorts and counts", () => {
    const shipped = order("ORD-2", {
      status: "shipped",
      createdAt: local(2026, 11, 2),
      totals: { total: 80 } as Order["totals"],
    });
    const delivered = order("ORD-1");
    const filters = { status: ["shipped"], from: "", to: "" };
    expect(matchesOrderFilters(shipped, filters)).toBe(true);
    expect(matchesOrderFilters(delivered, filters)).toBe(false);
    expect(matchesOrderFilters(delivered, { status: [], from: "2026-12-01", to: "" })).toBe(true);
    expect(orderSearchText(delivered)).toBe("ORD-1 Plaid Shirt SKU-85 Navy / M");
    const sorted = (sort: keyof typeof ORDER_SORTERS) =>
      [delivered, shipped].sort(ORDER_SORTERS[sort]).map((item) => item.number);
    expect(sorted("newest")).toEqual(["ORD-1", "ORD-2"]);
    expect(sorted("oldest")).toEqual(["ORD-2", "ORD-1"]);
    expect(sorted("totalHigh")).toEqual(["ORD-2", "ORD-1"]);
    expect(sorted("totalLow")).toEqual(["ORD-1", "ORD-2"]);
    const counts = statusCounts([delivered, shipped, order("ORD-3")]);
    expect(counts.get("delivered")).toBe(2);
    expect(counts.get("shipped")).toBe(1);
    expect(counts.get("cancelled")).toBe(0);
  });
});
