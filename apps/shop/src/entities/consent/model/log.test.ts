import { describe, expect, it } from "vitest";
import { CONSENT_CATEGORIES, OPTIONAL_CATEGORIES } from "./categories";
import { decideConsent, useConsentLogStore } from "./log";
import { MAX_CONSENT_RECORDS, consentRates } from "./record";
import { useConsentStore } from "./store";

const NOW = new Date("2026-12-17T10:00:00.000Z");

describe("consent decisions", () => {
  it("applies and logs accept all, reject all and custom choices", () => {
    expect(decideConsent("accept_all", undefined, NOW)).toMatchObject({ method: "accept_all" });
    expect(useConsentStore.getState()).toMatchObject({ analytics: true, marketing: true });
    decideConsent("reject_all", undefined, NOW);
    expect(useConsentStore.getState()).toMatchObject({ analytics: false, personalization: false });
    decideConsent("custom", { analytics: true, marketing: false, personalization: true }, NOW);
    expect(useConsentStore.getState()).toMatchObject({
      analytics: true,
      marketing: false,
      personalization: true,
    });
    expect(useConsentStore.getState().decidedAt).not.toBeNull();
    decideConsent("custom", undefined, NOW);
    expect(useConsentStore.getState().analytics).toBe(false);

    const records = useConsentLogStore.getState().records;
    expect(records.map((record) => record.method)).toEqual([
      "accept_all",
      "reject_all",
      "custom",
      "custom",
    ]);
    expect(records[0]).toMatchObject({ at: NOW.toISOString(), policyVersion: expect.any(String) });
  });

  it("reports opt-in rates", () => {
    expect(consentRates([]).methods.accept_all).toBe(0);
    decideConsent("accept_all", undefined, NOW);
    decideConsent("accept_all", undefined, NOW);
    decideConsent("reject_all", undefined, NOW);
    decideConsent("custom", { analytics: true, marketing: false, personalization: false }, NOW);
    const rates = consentRates(useConsentLogStore.getState().records);
    expect(rates.total).toBe(4);
    expect(rates.methods).toEqual({ accept_all: 0.5, reject_all: 0.25, custom: 0.25 });
    expect(rates.categories).toEqual({ analytics: 0.75, marketing: 0.5, personalization: 0.5 });
  });

  it("keeps the newest records and can be cleared or replaced", () => {
    for (let index = 0; index < MAX_CONSENT_RECORDS + 3; index += 1)
      decideConsent("reject_all", undefined, NOW);
    expect(useConsentLogStore.getState().records).toHaveLength(MAX_CONSENT_RECORDS);
    useConsentLogStore.getState().clear();
    expect(useConsentLogStore.getState().records).toEqual([]);
    useConsentLogStore.getState().replaceAll([
      {
        id: "x",
        at: NOW.toISOString(),
        method: "custom",
        choices: { analytics: false, marketing: false, personalization: false },
        policyVersion: "1",
        synthetic: true,
      },
    ]);
    expect(useConsentLogStore.getState().records).toHaveLength(1);
  });

  it("lists the storage of every category; only necessary is required", () => {
    expect(CONSENT_CATEGORIES.filter((category) => category.required).map((c) => c.id)).toEqual([
      "necessary",
    ]);
    expect(CONSENT_CATEGORIES.every((category) => category.storage.length > 0)).toBe(true);
    expect(OPTIONAL_CATEGORIES).toEqual(["analytics", "marketing", "personalization"]);
  });
});
