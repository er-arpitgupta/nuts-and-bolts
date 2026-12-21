import { describe, expect, it } from "vitest";
import { useConsentStore } from "@/entities/consent";
import { clearAttribution, currentAttribution, rememberAttribution } from "./store";

const NOW = new Date("2026-12-17T10:00:00.000Z");
const DAY = 86_400_000;

describe("attribution", () => {
  it("is only remembered with marketing consent", () => {
    expect(
      rememberAttribution({ kind: "affiliate", code: "EMMA15", partner: "Emma's Picks" }, NOW)
    ).toBe(false);
    expect(currentAttribution(NOW.getTime())).toBeNull();
    useConsentStore.getState().save({ analytics: false, marketing: true, personalization: false });
    expect(
      rememberAttribution({ kind: "affiliate", code: "EMMA15", partner: "Emma's Picks" }, NOW)
    ).toBe(true);
    expect(currentAttribution(NOW.getTime())).toMatchObject({ code: "EMMA15", kind: "affiliate" });
  });

  it("expires after the attribution window and can be cleared", () => {
    useConsentStore.getState().acceptAll();
    rememberAttribution({ kind: "referral", code: "EMMA-7F3K", partner: null }, NOW);
    expect(currentAttribution(NOW.getTime() + 29 * DAY)?.code).toBe("EMMA-7F3K");
    expect(currentAttribution(NOW.getTime() + 31 * DAY)).toBeNull();
    clearAttribution();
    expect(currentAttribution(NOW.getTime())).toBeNull();
  });
});
