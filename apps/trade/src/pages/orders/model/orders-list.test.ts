import { describe, expect, it } from "vitest";
import type { MessageKey } from "@nb/platform/i18n";
import { parseCsv } from "@nb/platform/lib/csv";
import {
  datePresetRange,
  exportOrdersCsv,
  inDateRange,
  isInvertedRange,
  listParamWithDefault,
  matchesOrderFilters,
  orderCsvHeaders,
  orderSearchText,
} from "./orders-list";
import { makeOrder } from "./test-fixtures";

/** Local-time ISO string, so date-range tests do not depend on the machine's time zone. */
const local = (year: number, month: number, day: number, hour = 12) =>
  new Date(year, month - 1, day, hour).toISOString();

describe("inDateRange", () => {
  it("includes both bounds as whole local days", () => {
    expect(inDateRange(local(2026, 12, 1, 0), "2026-12-01", "2026-12-31")).toBe(true);
    expect(inDateRange(local(2026, 12, 31, 23), "2026-12-01", "2026-12-31")).toBe(true);
    expect(inDateRange(local(2026, 11, 30, 23), "2026-12-01", "2026-12-31")).toBe(false);
    expect(inDateRange(local(2027, 1, 1, 0), "2026-12-01", "2026-12-31")).toBe(false);
  });

  it("supports open-ended ranges and ignores malformed bounds", () => {
    expect(inDateRange(local(2020, 1, 1), "", "")).toBe(true);
    expect(inDateRange(local(2026, 12, 5), "2026-12-01", "")).toBe(true);
    expect(inDateRange(local(2026, 11, 5), "2026-12-01", "")).toBe(false);
    expect(inDateRange(local(2026, 12, 5), "", "2026-12-04")).toBe(false);
    expect(inDateRange(local(2026, 12, 5), "yesterday", "2026-13-45")).toBe(true);
  });

  it("detects an inverted range", () => {
    expect(isInvertedRange("2026-12-10", "2026-12-01")).toBe(true);
    expect(isInvertedRange("2026-12-01", "2026-12-10")).toBe(false);
    expect(isInvertedRange("2026-12-10", "")).toBe(false);
  });
});

describe("datePresetRange", () => {
  const now = new Date(2026, 11, 16, 9, 30);
  it("ends today and starts 29 or 89 days earlier, or on January 1", () => {
    expect(datePresetRange("last30", now)).toEqual({ from: "2026-11-17", to: "2026-12-16" });
    expect(datePresetRange("last90", now)).toEqual({ from: "2026-09-18", to: "2026-12-16" });
    expect(datePresetRange("thisYear", now)).toEqual({ from: "2026-01-01", to: "2026-12-16" });
  });
});

describe("matchesOrderFilters", () => {
  const order = makeOrder({ status: "shipped", createdAt: local(2026, 12, 10) });
  it("combines the status selection and the date range", () => {
    expect(matchesOrderFilters(order, { status: [], from: "", to: "" })).toBe(true);
    expect(
      matchesOrderFilters(order, { status: ["processing", "shipped"], from: "2026-12-01", to: "" })
    ).toBe(true);
    expect(matchesOrderFilters(order, { status: ["delivered"], from: "", to: "" })).toBe(false);
    expect(matchesOrderFilters(order, { status: [], from: "2026-12-11", to: "" })).toBe(false);
  });
});

describe("orderSearchText", () => {
  it("covers number, PO, buyer, product titles, SKUs and quote numbers", () => {
    const text = orderSearchText(makeOrder());
    for (const term of ["ORD-1", "PO-77", "Bea Buyer", "Hex bolt", "SKU-2", "RFQ-9"])
      expect(text).toContain(term);
  });
});

describe("listParamWithDefault", () => {
  const param = listParamWithDefault(["processing", "shipped"]);
  it("uses the default when the URL has no value and keeps it out of the URL", () => {
    expect(param.parse(null)).toEqual(["processing", "shipped"]);
    expect(param.serialize(["shipped", "processing"])).toBeNull();
  });
  it("stores an explicitly empty selection as 'all'", () => {
    expect(param.serialize([])).toBe("all");
    expect(param.parse("all")).toEqual([]);
  });
  it("round-trips other selections", () => {
    expect(param.serialize(["delivered"])).toBe("delivered");
    expect(param.parse("delivered, cancelled")).toEqual(["delivered", "cancelled"]);
  });
});

describe("order CSV export", () => {
  const t = (key: MessageKey) => `[${key}]`;

  it("translates the headers in the column order of ordersToCsv", () => {
    expect(orderCsvHeaders(t)).toEqual([
      "[orders.csv.number]",
      "[orders.csv.date]",
      "[orders.csv.status]",
      "[orders.csv.buyer]",
      "[orders.csv.po]",
      "[orders.csv.units]",
      "[orders.csv.total]",
    ]);
  });

  it("writes one row per order with translated statuses", () => {
    const rows = parseCsv(
      exportOrdersCsv([makeOrder({ status: "pending_approval", total: 1234.5 })], t)
    );
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual([
      "ORD-1",
      "2026-12-10",
      "[orders.status.pending_approval]",
      "Bea Buyer",
      "PO-77",
      "15",
      "1234.50",
    ]);
  });
});
