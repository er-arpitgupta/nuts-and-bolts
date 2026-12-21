import { describe, expect, it } from "vitest";
import { bnplProviders, instalmentSchedule, splitInstalments } from "./instalments";

describe("buy now, pay later", () => {
  it("splits a total into payments that add up to it", () => {
    expect(splitInstalments(100)).toEqual([25, 25, 25, 25]);
    expect(splitInstalments(100.01)).toEqual([25.01, 25, 25, 25]);
    expect(splitInstalments(109.19)).toEqual([27.32, 27.29, 27.29, 27.29]);
    expect(splitInstalments(10, 3)).toEqual([3.34, 3.33, 3.33]);
    const parts = splitInstalments(719.99);
    expect(Math.round(parts.reduce((sum, part) => sum + part, 0) * 100) / 100).toBe(719.99);
  });

  it("offers the providers that accept the amount", () => {
    expect(bnplProviders(20)).toEqual([]);
    expect(bnplProviders(100).map((provider) => provider.id)).toEqual(["klarna", "afterpay"]);
    expect(bnplProviders(1800).map((provider) => provider.id)).toEqual(["afterpay"]);
    expect(bnplProviders(5000)).toEqual([]);
  });

  it("schedules a payment every two weeks from today", () => {
    const now = new Date(2026, 11, 17);
    const schedule = instalmentSchedule(100, now);
    expect(schedule).toHaveLength(4);
    expect(schedule[0]!.date.getTime()).toBe(now.getTime());
    expect(schedule[3]!.date.getTime() - now.getTime()).toBe(42 * 86_400_000);
  });
});
