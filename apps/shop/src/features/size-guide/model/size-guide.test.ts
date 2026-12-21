import { describe, expect, it } from "vitest";
import {
  APPAREL_CHART,
  SHOE_CHART,
  fromCm,
  suggestApparelSize,
  suggestShoeSize,
  toCm,
} from "./size-guide";

describe("size guide", () => {
  it("has a row per apparel and shoe size", () => {
    expect(APPAREL_CHART.map((row) => row.size)).toEqual(["XS", "S", "M", "L", "XL"]);
    expect(SHOE_CHART.map((row) => row.eu)).toEqual([
      "37",
      "38",
      "39",
      "40",
      "41",
      "42",
      "43",
      "44",
    ]);
  });

  it("converts between centimetres and inches", () => {
    expect(fromCm(100, "cm")).toBe(100);
    expect(fromCm(100, "in")).toBe(39.4);
    expect(toCm(10, "in")).toBeCloseTo(25.4);
    expect(toCm(25, "cm")).toBe(25);
  });

  it("suggests a clothing size from the chest measurement", () => {
    expect(suggestApparelSize(80)).toBe("XS");
    expect(suggestApparelSize(96)).toBe("M");
    expect(suggestApparelSize(99.5)).toBe("L");
    expect(suggestApparelSize(115)).toBe("XL");
    expect(suggestApparelSize(60)).toBeNull();
    expect(suggestApparelSize(130)).toBeNull();
    expect(suggestApparelSize(Number.NaN)).toBeNull();
  });

  it("suggests the smallest shoe size that fits", () => {
    expect(suggestShoeSize(23)).toBe("37");
    expect(suggestShoeSize(25.4)).toBe("40");
    expect(suggestShoeSize(25.5)).toBe("41");
    expect(suggestShoeSize(28.5)).toBeNull();
    expect(suggestShoeSize(20)).toBeNull();
  });
});
