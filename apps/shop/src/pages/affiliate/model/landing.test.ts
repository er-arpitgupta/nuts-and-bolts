import { describe, expect, it } from "vitest";
import { demoPromotions } from "@/entities/promotion";
import { landingTarget, resolveLanding, usesLeft } from "./landing";

const NOW = Date.parse("2026-12-17T10:00:00.000Z");
const promotions = demoPromotions(NOW);
const referrers: Record<string, { id: string; name: string }> = {
  "EMMA-7F3K": { id: "cus_emma", name: "Emma Wilson" },
};
const context = (fields: Partial<Parameters<typeof resolveLanding>[1]> = {}) => ({
  promotions,
  findReferrer: (code: string) => referrers[code] ?? null,
  viewerId: null,
  now: NOW,
  ...fields,
});

describe("affiliate and referral landing", () => {
  it("recognises live affiliate codes, case- and space-insensitively", () => {
    const landing = resolveLanding(" emma15 ", context());
    expect(landing).toMatchObject({ kind: "affiliate", promotion: { id: "emma15" } });
    expect(resolveLanding("Tech%20Talk", context())).toMatchObject({ kind: "affiliate" });
  });

  it("explains why an affiliate code can't be used", () => {
    const expired = promotions.map((promotion) =>
      promotion.id === "emma15" ? { ...promotion, endsAt: "2026-01-01T00:00:00.000Z" } : promotion
    );
    expect(resolveLanding("EMMA15", context({ promotions: expired }))).toMatchObject({
      kind: "unavailable",
      reason: "expired",
    });
    const usedUp = promotions.map((promotion) =>
      promotion.id === "emma15" ? { ...promotion, uses: 500 } : promotion
    );
    expect(resolveLanding("EMMA15", context({ promotions: usedUp }))).toMatchObject({
      reason: "usedUp",
    });
  });

  it("does not treat ordinary promotion codes as affiliate links", () => {
    expect(resolveLanding("SAVE20", context())).toEqual({ kind: "invalid", code: "SAVE20" });
    expect(resolveLanding(undefined, context())).toEqual({ kind: "invalid", code: "" });
    expect(resolveLanding("%E0%A4%A", context())).toMatchObject({ kind: "invalid" });
  });

  it("recognises referral codes, the visitor's own link and the welcome offer", () => {
    expect(resolveLanding("emma-7f3k", context())).toMatchObject({
      kind: "referral",
      code: "EMMA-7F3K",
      referrer: { name: "Emma Wilson" },
      own: false,
      welcome: { code: "WELCOME10" },
    });
    expect(resolveLanding("EMMA-7F3K", context({ viewerId: "cus_emma" }))).toMatchObject({
      own: true,
    });
    const noWelcome = promotions.filter((promotion) => promotion.code !== "WELCOME10");
    expect(resolveLanding("EMMA-7F3K", context({ promotions: noWelcome }))).toMatchObject({
      welcome: null,
    });
  });

  it("sends shoppers to the promotion's category and counts the uses left", () => {
    const techtalk = promotions.find((promotion) => promotion.id === "techtalk")!;
    expect(landingTarget(techtalk)).toBe("/products");
    expect(landingTarget({ categories: ["beauty"], productIds: [] })).toBe("/category/beauty");
    expect(usesLeft({ maxUses: 500, uses: 137 })).toBe(363);
    expect(usesLeft({ maxUses: null, uses: 3 })).toBeNull();
    expect(usesLeft({ maxUses: 5, uses: 9 })).toBe(0);
  });
});
