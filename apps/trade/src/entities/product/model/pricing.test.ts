import { describe, expect, it } from "vitest";
import {
  buildTiers,
  nextTier,
  normalizeQuantity,
  quantityIssue,
  tierFor,
  unitPriceFor,
  backorderedUnits,
} from "./pricing";

const product = (overrides: Partial<{ price: number; moq: number; packSize: number }> = {}) => {
  const price = overrides.price ?? 10;
  const moq = overrides.moq ?? 1;
  const packSize = overrides.packSize ?? 1;
  return { price, moq, packSize, stock: 20, tiers: buildTiers(price, moq, packSize) };
};

describe("buildTiers", () => {
  it("starts at the MOQ and grows thresholds with it", () => {
    expect(buildTiers(10, 1, 1).map((tier) => tier.minQty)).toEqual([1, 10, 50, 100]);
    expect(buildTiers(10, 8, 1).map((tier) => tier.minQty)).toEqual([8, 16, 50, 100]);
  });

  it("rounds thresholds up to whole packs and applies 0/5/10/15 % discounts in cents", () => {
    const tiers = buildTiers(9.99, 48, 6);
    expect(tiers.map((tier) => tier.minQty)).toEqual([48, 96, 240, 480]);
    expect(tiers.map((tier) => tier.unitPrice)).toEqual([9.99, 9.49, 8.99, 8.49]);
  });

  it("drops thresholds that do not increase", () => {
    expect(buildTiers(5, 100, 1).map((tier) => tier.minQty)).toEqual([100, 200, 500, 1000]);
  });
});

describe("tier lookup", () => {
  const item = product({ price: 100 });

  it("picks the highest tier reached by the quantity", () => {
    expect(tierFor(item, 1).discountPercent).toBe(0);
    expect(unitPriceFor(item, 10)).toBe(95);
    expect(unitPriceFor(item, 99)).toBe(90);
    expect(unitPriceFor(item, 500)).toBe(85);
  });

  it("reports how many units reach the next tier", () => {
    expect(nextTier(item, 4)).toMatchObject({ unitsToGo: 6, tier: { minQty: 10 } });
    expect(nextTier(item, 100)).toBeNull();
  });
});

describe("quantities", () => {
  const packed = product({ moq: 12, packSize: 6 });

  it("normalises to whole packs, at least the MOQ", () => {
    expect(normalizeQuantity(packed, 1)).toBe(12);
    expect(normalizeQuantity(packed, 13)).toBe(18);
    expect(normalizeQuantity(packed, "24")).toBe(24);
    expect(normalizeQuantity(packed, 999999)).toBe(9996);
  });

  it("returns null for input that is not a number", () => {
    expect(normalizeQuantity(packed, "")).toBeNull();
    expect(normalizeQuantity(packed, "abc")).toBeNull();
  });

  it("explains why a quantity is invalid", () => {
    expect(quantityIssue(packed, 6)).toBe("belowMoq");
    expect(quantityIssue(packed, 14)).toBe("notPackMultiple");
    expect(quantityIssue(packed, 1.5)).toBe("invalid");
    expect(quantityIssue(packed, 10000)).toBe("tooMany");
    expect(quantityIssue(packed, 18)).toBeNull();
  });

  it("counts backordered units beyond stock", () => {
    expect(backorderedUnits({ stock: 20 }, 25)).toBe(5);
    expect(backorderedUnits({ stock: 20 }, 5)).toBe(0);
  });
});
