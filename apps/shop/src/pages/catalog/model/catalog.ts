import type { CategoryGroup } from "@nb/commerce/product";

/** Catalogue page helpers (pure, unit-tested). */

/** The category group whose categories are exactly the selection (header group links use these). */
export function matchingGroup(categories: readonly string[], groups: readonly CategoryGroup[]) {
  if (!categories.length) return null;
  const selected = new Set(categories);
  return (
    groups.find(
      (group) =>
        group.categories.length === selected.size &&
        group.categories.every((slug) => selected.has(slug))
    ) ?? null
  );
}

export const groupHref = (group: Pick<CategoryGroup, "categories">) =>
  `/products?category=${group.categories.join(",")}`;
