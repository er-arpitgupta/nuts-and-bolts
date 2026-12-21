import { describe, expect, it } from "vitest";
import { sizeRange, valuesDiffer } from "./compare";

describe("comparison", () => {
  it("detects rows that differ and summarises sizes", () => {
    expect(valuesDiffer([1])).toBe(false);
    expect(valuesDiffer([{ a: 1 }, { a: 1 }])).toBe(false);
    expect(valuesDiffer([["navy"], ["navy", "red"]])).toBe(true);
    expect(sizeRange([])).toBeNull();
    expect(sizeRange(["M"])).toBe("M");
    expect(sizeRange(["XS", "S", "M", "L", "XL"])).toBe("XS–XL");
  });
});
