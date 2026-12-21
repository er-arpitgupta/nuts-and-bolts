import { describe, expect, it } from "vitest";
import {
  draftFromPromotion,
  emptyPromotionDraft,
  fromLocalInput,
  kindHasValue,
  promotionStatus,
  toLocalInput,
  validatePromotionDraft,
  type PromotionDraft,
} from "./admin";
import { demoPromotions } from "./store";

const NOW = Date.parse("2026-12-17T10:00:00.000Z");
const promotions = demoPromotions(NOW);
const byId = (id: string) => promotions.find((promotion) => promotion.id === id)!;
const draft = (fields: Partial<PromotionDraft> = {}): PromotionDraft => ({
  ...emptyPromotionDraft(),
  name: "Winter sale",
  ...fields,
});

describe("promotion status", () => {
  it("reports live, scheduled, expired, inactive and used-up promotions", () => {
    expect(promotionStatus(byId("welcome10"), NOW)).toBe("live");
    expect(promotionStatus(byId("flash-weekend"), NOW)).toBe("scheduled");
    expect(promotionStatus({ ...byId("save20"), endsAt: "2026-01-01T00:00:00.000Z" }, NOW)).toBe(
      "expired"
    );
    expect(promotionStatus({ ...byId("save20"), active: false }, NOW)).toBe("inactive");
    expect(promotionStatus({ ...byId("emma15"), uses: 500 }, NOW)).toBe("used_up");
  });
});

describe("promotion form", () => {
  it("round-trips local date-time inputs", () => {
    const local = toLocalInput("2026-12-24T18:30:00.000Z");
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(fromLocalInput(local)).toBe("2026-12-24T18:30:00.000Z");
    expect(toLocalInput(null)).toBe("");
    expect(toLocalInput("not a date")).toBe("");
    expect(fromLocalInput("  ")).toBeNull();
    expect(fromLocalInput("nonsense")).toBeNull();
  });

  it("turns a valid draft into promotion input with a normalised code", () => {
    const { errors, input } = validatePromotionDraft(
      draft({ code: " winter 25 ", value: "25", categories: ["beauty"], maxUses: "100" }),
      promotions
    );
    expect(errors).toEqual({});
    expect(input).toMatchObject({
      name: "Winter sale",
      code: "WINTER25",
      value: 25,
      categories: ["beauty"],
      maxUses: 100,
      affiliate: null,
      giftProductId: null,
    });
    expect(
      validatePromotionDraft(draft({ kind: "free_shipping", value: "" }), promotions).input
    ).toMatchObject({
      code: null,
      value: 0,
    });
  });

  it("rejects duplicate and malformed codes, but not the promotion's own code", () => {
    expect(validatePromotionDraft(draft({ code: "save20" }), promotions).errors.code).toBe(
      "codeTaken"
    );
    expect(
      validatePromotionDraft(draft({ code: "SAVE20" }), promotions, "save20").errors.code
    ).toBeUndefined();
    expect(validatePromotionDraft(draft({ code: "a!" }), promotions).errors.code).toBe(
      "codeFormat"
    );
  });

  it("checks values, scope, dates and limits", () => {
    const { errors, input } = validatePromotionDraft(
      draft({
        name: "",
        value: "150",
        minSubtotal: "-1",
        startsAt: "2026-12-20T10:00",
        endsAt: "2026-12-19T10:00",
        maxUses: "1.5",
        affiliate: "x".repeat(81),
      }),
      promotions
    );
    expect(input).toBeNull();
    expect(errors).toEqual({
      name: "required",
      value: "percentRange",
      minSubtotal: "notNegative",
      endsAt: "endBeforeStart",
      maxUses: "integer",
      affiliate: "tooLong",
    });
    expect(
      validatePromotionDraft(draft({ kind: "amount", value: "0" }), promotions).errors.value
    ).toBe("positive");
    expect(validatePromotionDraft(draft({ kind: "gift" }), promotions).errors.giftProductId).toBe(
      "giftProduct"
    );
    expect(validatePromotionDraft(draft({ name: "x".repeat(81) }), promotions).errors.name).toBe(
      "tooLong"
    );
    expect(
      validatePromotionDraft(draft({ startsAt: "garbage", endsAt: "garbage" }), promotions).errors
    ).toMatchObject({ startsAt: "required", endsAt: "required" });
  });

  it("requires flash sales to be automatic percent cuts with an end", () => {
    expect(validatePromotionDraft(draft({ flash: true }), promotions).errors.flash).toBe(
      "flashRules"
    );
    expect(
      validatePromotionDraft(
        draft({ flash: true, code: "FLASHY", endsAt: "2026-12-31T10:00" }),
        promotions
      ).errors.flash
    ).toBe("flashRules");
    expect(
      validatePromotionDraft(draft({ flash: true, endsAt: "2026-12-31T10:00" }), promotions).errors
    ).toEqual({});
  });

  it("fills the form from an existing promotion", () => {
    const form = draftFromPromotion(byId("emma15"));
    expect(form).toMatchObject({ code: "EMMA15", affiliate: "Emma's Picks", maxUses: "500" });
    expect(draftFromPromotion(byId("free-shipping"))).toMatchObject({ code: "", maxUses: "" });
    expect(kindHasValue("gift")).toBe(false);
    expect(kindHasValue("bogo")).toBe(true);
  });
});
