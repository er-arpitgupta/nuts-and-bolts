import { describe, expect, it } from "vitest";
import { fitSuggestionLimits } from "./suggestions";

const limits = { categories: 3, products: 5, recent: 5 };

describe("fitSuggestionLimits", () => {
  it("keeps the configured limits when everything fits", () => {
    expect(fitSuggestionLimits(limits, 12)).toEqual(limits);
  });

  it("trims products first (down to one), then categories, leaving a row for 'See all'", () => {
    expect(fitSuggestionLimits(limits, 6)).toEqual({ categories: 3, products: 2, recent: 5 });
    expect(fitSuggestionLimits(limits, 3)).toEqual({ categories: 1, products: 1, recent: 3 });
    expect(fitSuggestionLimits(limits, 2)).toEqual({ categories: 0, products: 1, recent: 2 });
  });

  it("never shows more than configured, even with room to spare", () => {
    expect(fitSuggestionLimits({ categories: 0, products: 2, recent: 1 }, 20)).toEqual({
      categories: 0,
      products: 2,
      recent: 1,
    });
  });
});
