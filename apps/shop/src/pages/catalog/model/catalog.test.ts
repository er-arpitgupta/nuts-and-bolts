import { describe, expect, it } from "vitest";
import { CATEGORY_GROUPS } from "@nb/commerce/product";
import { groupHref, matchingGroup } from "./catalog";

describe("catalogue headings", () => {
  it("recognises a category group selection", () => {
    const beauty = CATEGORY_GROUPS.find((group) => group.id === "beauty")!;
    expect(matchingGroup([...beauty.categories].reverse(), CATEGORY_GROUPS)?.id).toBe("beauty");
    expect(matchingGroup(["beauty"], CATEGORY_GROUPS)).toBeNull();
    expect(matchingGroup([], CATEGORY_GROUPS)).toBeNull();
    expect(groupHref(beauty)).toBe("/products?category=beauty,fragrances,skin-care");
  });
});
