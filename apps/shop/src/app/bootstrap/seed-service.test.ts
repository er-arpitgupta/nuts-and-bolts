import { describe, expect, it } from "vitest";
import { EXPERIMENTS, experimentResults, funnel, isSynthetic } from "@/entities/analytics";
import { newCustomerRecord } from "@/entities/customer";
import { registryProgress, searchRegistries } from "@/entities/registry";
import type { SeedContext } from "./seed";
import { demoRegistry, syntheticConsent, syntheticEvents } from "./seed-service-data";

const now = new Date("2026-12-17T12:00:00.000Z");
const customer = (name: string) => newCustomerRecord({ name, email: `${name}@example.com` }, now);
const context: SeedContext = {
  now,
  customers: {
    emma: customer("emma"),
    liam: customer("liam"),
    sofia: customer("sofia"),
    operator: customer("olivia"),
  },
};

describe("content seed", () => {
  it("creates Emma's public wedding registry with some gifts bought", () => {
    const registry = demoRegistry(context);
    expect(registry).toMatchObject({
      ownerId: context.customers.emma.id,
      privacy: "public",
      eventType: "wedding",
    });
    const progress = registryProgress(registry);
    expect(progress.purchased).toBeGreaterThan(0);
    expect(progress.remaining).toBeGreaterThan(0);
    expect(searchRegistries([registry], "emma wedding", { now }).map((item) => item.id)).toEqual([
      registry.id,
    ]);
  });

  it("writes labelled synthetic events of the last 14 days with a full funnel and both variants", () => {
    const events = syntheticEvents(now);
    expect(events.length).toBeGreaterThan(100);
    expect(events.every(isSynthetic)).toBe(true);
    expect(events.every((event) => event.visitorId.startsWith("synthetic-"))).toBe(true);
    expect(events.every((event) => Date.parse(event.at) <= now.getTime())).toBe(true);
    expect(Date.parse(events[0]!.at)).toBeGreaterThan(now.getTime() - 15 * 86_400_000);
    expect(funnel(events).every((step) => step.visitors > 0)).toBe(true);
    for (const result of experimentResults(events)) {
      expect(result.variants).toHaveLength(EXPERIMENTS[result.id].length);
      expect(result.variants.every((variant) => variant.exposures > 0)).toBe(true);
    }
    expect(syntheticEvents(now)).toEqual(events);
  });

  it("writes synthetic consent decisions", () => {
    const records = syntheticConsent(now);
    expect(records).toHaveLength(30);
    expect(records.every((record) => record.synthetic)).toBe(true);
    expect(new Set(records.map((record) => record.method)).size).toBe(3);
  });
});
