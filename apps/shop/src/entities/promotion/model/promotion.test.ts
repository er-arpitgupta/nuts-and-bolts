import { describe, expect, it } from "vitest";
import {
  availabilityProblem,
  evaluatePromotions,
  flashSaleFor,
  freeShippingThreshold,
  inScope,
  liveFlashSales,
  normalizeCode,
  unitPriceFor,
} from "./engine";
import { demoPromotions, rollFlashSales, usePromotionsStore } from "./store";
import type { PricedItem, Promotion } from "./types";

const NOW = Date.UTC(2026, 11, 17, 12);
const promotions = demoPromotions(NOW);
const byId = (id: string) => promotions.find((promotion) => promotion.id === id)!;
const item = (
  productId: number,
  category: string,
  unitPrice: number,
  quantity = 1
): PricedItem => ({
  productId,
  category,
  unitPrice,
  quantity,
});
const evaluate = (items: PricedItem[], codes: string[] = [], isFirstOrder = false) =>
  evaluatePromotions({ items, codes, promotions, now: NOW, isFirstOrder });

describe("promotion availability", () => {
  it("checks the active flag, the window and the use limit", () => {
    const promo = byId("emma15");
    expect(availabilityProblem(promo, NOW)).toBeNull();
    expect(availabilityProblem({ ...promo, active: false }, NOW)).toBe("inactive");
    expect(availabilityProblem({ ...promo, startsAt: new Date(NOW + 1).toISOString() }, NOW)).toBe(
      "notStarted"
    );
    expect(availabilityProblem({ ...promo, endsAt: new Date(NOW).toISOString() }, NOW)).toBe(
      "expired"
    );
    expect(availabilityProblem({ ...promo, uses: 500 }, NOW)).toBe("usedUp");
  });

  it("scopes by category or product id, and an empty scope means everything", () => {
    expect(inScope({ categories: [], productIds: [] }, { id: 1, category: "tops" })).toBe(true);
    expect(inScope({ categories: ["tops"], productIds: [] }, { id: 1, category: "tops" })).toBe(
      true
    );
    expect(inScope({ categories: [], productIds: [7] }, { productId: 7, category: "x" })).toBe(
      true
    );
    expect(inScope({ categories: ["tops"], productIds: [] }, { id: 1, category: "x" })).toBe(false);
  });

  it("normalises codes", () => expect(normalizeCode(" save 20 ")).toBe("SAVE20"));
});

describe("flash sales", () => {
  it("picks the live flash sale and prices the unit with it", () => {
    const phone = { id: 121, category: "smartphones", price: 100 };
    expect(flashSaleFor(phone, promotions, NOW)?.id).toBe("flash-phones");
    expect(unitPriceFor(phone, promotions, NOW)).toBe(80);
    expect(unitPriceFor({ id: 1, category: "tops", price: 19.99 }, promotions, NOW)).toBe(19.99);
  });

  it("ignores upcoming sales and lists live ones soonest-ending first", () => {
    expect(flashSaleFor({ id: 2, category: "furniture" }, promotions, NOW)).toBeNull();
    expect(liveFlashSales(promotions, NOW).map((promotion) => promotion.id)).toEqual([
      "flash-watches",
      "flash-phones",
    ]);
  });

  it("rolls ended demo flash sales forward by whole days", () => {
    const later = NOW + 3 * 86_400_000;
    const rolled = rollFlashSales(promotions, later);
    expect(liveFlashSales(rolled, later).length).toBeGreaterThan(0);
    expect(rolled.find((promotion) => promotion.id === "welcome10")).toBe(byId("welcome10"));
  });
});

describe("evaluatePromotions", () => {
  it("applies automatic free shipping above the threshold", () => {
    expect(freeShippingThreshold(promotions, NOW)).toBe(75);
    expect(evaluate([item(1, "tops", 40, 2)]).freeShipping).toBe(true);
    expect(evaluate([item(1, "tops", 40)]).freeShipping).toBe(false);
  });

  it("takes percent and amount codes off the eligible items only", () => {
    const beauty = evaluate([item(1, "beauty", 50), item(2, "tops", 50)], ["beauty15"]);
    expect(beauty.discount).toBe(7.5);
    expect(evaluate([item(1, "tops", 200)], ["SAVE20"]).discount).toBe(20);
  });

  it("explains rejected codes", () => {
    const result = evaluate([item(1, "tops", 100)], ["SAVE20", "NOPE", "WELCOME10", "BEAUTY15"]);
    expect(result.rejected).toEqual([
      { code: "SAVE20", problem: "minimum", minSubtotal: 150 },
      { code: "NOPE", problem: "unknown" },
      { code: "WELCOME10", problem: "firstOrder" },
      { code: "BEAUTY15", problem: "notApplicable" },
    ]);
    expect(evaluate([item(1, "tops", 10)], ["WELCOME10", "welcome10"], true).rejected).toEqual([
      { code: "WELCOME10", problem: "duplicate" },
    ]);
  });

  it("uses one money-off code, but free-shipping codes combine with it", () => {
    const result = evaluate([item(1, "tops", 200)], ["SAVE20", "WELCOME10", "FREESHIP"], true);
    expect(result.applied.map((entry) => entry.promotion.id)).toEqual([
      "free-shipping",
      "save20",
      "freeship",
    ]);
    expect(result.rejected).toEqual([{ code: "WELCOME10", problem: "duplicate" }]);
    expect(result.discount).toBe(20);
  });

  it("gives the cheaper unit of each pair off with buy-one-get-one", () => {
    const result = evaluate(
      [item(1, "sunglasses", 40), item(2, "mobile-accessories", 20, 2), item(3, "tops", 99)],
      ["PAIRUP"]
    );
    // Units 40, 20, 20 → one pair (40 + 20): 50% off 20.
    expect(result.discount).toBe(10);
  });

  it("adds the free gift above its threshold and never discounts more than the subtotal", () => {
    expect(evaluate([item(1, "tops", 260)]).gifts).toEqual([118]);
    const capped = evaluatePromotions({
      items: [item(1, "tops", 5)],
      codes: ["BIG"],
      promotions: [{ ...byId("save20"), id: "big", code: "BIG", minSubtotal: 0 } as Promotion],
      now: NOW,
      isFirstOrder: false,
    });
    expect(capped.discount).toBe(5);
  });
});

describe("promotions store", () => {
  it("creates, updates, counts uses and removes promotions", () => {
    const store = usePromotionsStore.getState();
    store.replaceAll(promotions);
    const created = store.create({ ...byId("save20"), code: " spring 5 ", name: "Spring" });
    expect(created.code).toBe("SPRING5");
    usePromotionsStore.getState().update(created.id, { code: "", value: 7 });
    let saved = usePromotionsStore.getState().promotions.find((p) => p.id === created.id)!;
    expect(saved.code).toBeNull();
    expect(saved.value).toBe(7);
    usePromotionsStore.getState().update(created.id, { name: "Renamed" });
    usePromotionsStore.getState().recordUse([created.id]);
    saved = usePromotionsStore.getState().promotions.find((p) => p.id === created.id)!;
    expect(saved.uses).toBe(1);
    expect(saved.name).toBe("Renamed");
    usePromotionsStore.getState().remove(created.id);
    expect(usePromotionsStore.getState().promotions).toHaveLength(promotions.length);
  });
});
