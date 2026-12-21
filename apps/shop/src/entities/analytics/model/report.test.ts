import { describe, expect, it } from "vitest";
import type { AnalyticsEvent, AnalyticsEventName, AnalyticsProps } from "./analytics";
import {
  conversionRate,
  countByName,
  dailyCounts,
  experimentResults,
  funnel,
  isSynthetic,
  recentEvents,
  topSearches,
  uniqueVisitors,
} from "./report";

const NOW = new Date(2026, 11, 17, 12, 0).getTime();
const HOUR = 3_600_000;

const event = (
  name: AnalyticsEventName,
  visitorId: string,
  hoursAgo = 1,
  props: AnalyticsProps = {}
): AnalyticsEvent => ({
  name,
  visitorId,
  at: new Date(NOW - hoursAgo * HOUR).toISOString(),
  props,
});

describe("analytics report", () => {
  const events = [
    event("page_view", "a", 1),
    event("page_view", "b", 30),
    event("view_item", "a", 1),
    event("view_item", "b", 30),
    event("view_item", "c", 2),
    event("add_to_cart", "a", 1),
    event("add_to_cart", "c", 2),
    event("begin_checkout", "a", 1),
    event("purchase", "a", 0.5, { value: 42 }),
    event("purchase", "d", 0.5),
    event("search", "a", 3, { query: " Watch " }),
    event("search", "b", 3, { q: "watch" }),
    event("search", "c", 3, { term: "Sofa" }),
    event("search", "c", 3, { query: 12 }),
    event("page_view", "old", 24 * 20, { synthetic: true }),
  ];

  it("filters by period and demo data", () => {
    expect(recentEvents(events, 14, NOW)).toHaveLength(events.length - 1);
    expect(recentEvents(events, 30, NOW, { includeSynthetic: false })).toHaveLength(
      events.length - 1
    );
    expect(recentEvents(events, 30, NOW)).toHaveLength(events.length);
    expect(isSynthetic(events.at(-1)!)).toBe(true);
    expect(uniqueVisitors(events)).toBe(5);
  });

  it("counts events per name and per day", () => {
    expect(countByName(events).slice(0, 2)).toEqual([
      { name: "search", count: 4 },
      { name: "page_view", count: 3 },
    ]);
    const days = dailyCounts(events, 3, NOW, ["page_view"]);
    expect(days.map((day) => day.count)).toEqual([0, 1, 1]);
    expect(dailyCounts(events, 2, NOW).at(-1)!.count).toBe(12);
  });

  it("builds a strict funnel by visitor", () => {
    expect(funnel(events)).toEqual([
      { step: "view_item", visitors: 3, stepRate: 1, overallRate: 1 },
      { step: "add_to_cart", visitors: 2, stepRate: 2 / 3, overallRate: 2 / 3 },
      { step: "begin_checkout", visitors: 1, stepRate: 0.5, overallRate: 1 / 3 },
      { step: "purchase", visitors: 1, stepRate: 1, overallRate: 1 / 3 },
    ]);
    expect(funnel([]).every((row) => row.visitors === 0 && row.overallRate === 0)).toBe(true);
    expect(funnel([]).map((row) => row.stepRate)).toEqual([1, 0, 0, 0]);
  });

  it("ranks searched terms", () => {
    expect(topSearches(events)).toEqual([
      { term: "watch", count: 2 },
      { term: "sofa", count: 1 },
    ]);
    expect(topSearches(events, 1)).toHaveLength(1);
  });

  it("measures conversion per experiment variant after exposure", () => {
    const results = experimentResults([
      event("experiment_exposure", "a", 5, { experiment: "cart-upsell", variant: "off" }),
      event("experiment_exposure", "a", 4, { experiment: "cart-upsell", variant: "on" }),
      event("experiment_exposure", "b", 5, { experiment: "cart-upsell", variant: "on" }),
      event("experiment_exposure", "c", 5, { experiment: "cart-upsell", variant: "on" }),
      event("purchase", "a", 1),
      event("purchase", "b", 1),
      event("purchase", "c", 6),
    ]);
    const upsell = results.find((result) => result.id === "cart-upsell")!;
    expect(upsell.variants).toEqual([
      { variant: "off", exposures: 1, conversions: 1, rate: 1 },
      { variant: "on", exposures: 2, conversions: 1, rate: 0.5 },
    ]);
    expect(upsell.uplift).toBeCloseTo(-0.5);
    const hero = results.find((result) => result.id === "home-hero")!;
    expect(hero.variants.every((variant) => variant.exposures === 0)).toBe(true);
    expect(hero.uplift).toBeNull();
  });

  it("computes the visitor conversion rate", () => {
    expect(conversionRate(events)).toBeCloseTo(2 / 5);
    expect(conversionRate([])).toBe(0);
  });
});
