import { describe, expect, it } from "vitest";
import { BRANCHES } from "@nb/commerce/location";
import { branchStock, deliveryEstimate, normalizePostcode, transitDays } from "./estimate";

describe("delivery estimate", () => {
  it("accepts ZIP and postal codes", () => {
    expect(normalizePostcode(" 78704 ")).toBe("78704");
    expect(normalizePostcode("a1n  5b8")).toBe("A1N 5B8");
    expect(normalizePostcode("78704-1234")).toBe("78704-1234");
    expect(normalizePostcode("SW1A 1AA")).toBe("SW1A 1AA");
    expect(normalizePostcode("abc")).toBeNull();
    expect(normalizePostcode("12")).toBeNull();
    expect(normalizePostcode("<script>")).toBeNull();
  });

  it("estimates transit by distance zone", () => {
    expect(transitDays("78704")).toEqual({ min: 1, max: 2 });
    expect(transitDays("10001")).toEqual({ min: 4, max: 5 });
    expect(transitDays("60601")).toEqual({ min: 2, max: 3 });
    expect(transitDays("A1N 5B8")).toEqual({ min: 3, max: 5 });
  });

  it("adds dispatch and transit in business days", () => {
    // Thursday 17 December 2026.
    const now = new Date(2026, 11, 17, 10);
    const quick = deliveryEstimate({ leadTime: "overnight", postcode: "78704", now });
    expect(quick.from.toDateString()).toBe(new Date(2026, 11, 21).toDateString()); // Mon
    expect(quick.to.toDateString()).toBe(new Date(2026, 11, 22).toDateString()); // Tue
    const slow = deliveryEstimate({ leadTime: "2w", postcode: "10001", now });
    expect(slow.from.getTime()).toBeGreaterThan(quick.to.getTime());
    expect(slow.to.getTime()).toBeGreaterThan(slow.from.getTime());
  });

  it("counts pre-orders from the release date", () => {
    const now = new Date(2026, 11, 17, 10);
    const estimate = deliveryEstimate({
      leadTime: "1-2d",
      postcode: "78704",
      now,
      preorderDate: new Date(2027, 0, 29).toISOString(),
    });
    expect(estimate.from.getTime()).toBeGreaterThan(new Date(2027, 0, 29).getTime());
    const past = deliveryEstimate({
      leadTime: "1-2d",
      postcode: "78704",
      now,
      preorderDate: new Date(2026, 0, 1).toISOString(),
    });
    expect(past).toEqual(deliveryEstimate({ leadTime: "1-2d", postcode: "78704", now }));
  });

  it("lists stores by stock with their opening state", () => {
    // A Wednesday at noon: weekday hours apply.
    const rows = branchStock(85, 60, BRANCHES, new Date(2026, 11, 16, 12).getTime());
    expect(rows).toHaveLength(BRANCHES.length);
    expect(rows[0]!.stock).toBeGreaterThanOrEqual(rows.at(-1)!.stock);
    expect(rows.every((row) => row.open && row.hoursToday === "07:00-17:00")).toBe(true);
    expect(branchStock(85, 0, BRANCHES, Date.now()).every((row) => row.stock === 0)).toBe(true);
  });
});
