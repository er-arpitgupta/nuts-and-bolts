import type { CategoryGroup } from "@nb/commerce/product";
import type { Order } from "@/entities/order";
import type { RetailProduct } from "@/entities/product";

/** Home page selections (pure, unit-tested). */

const HERO_SLIDES = ["editorial", "deals", "tech", "beauty"] as const;
export type HeroSlideId = (typeof HERO_SLIDES)[number];

/** Category groups shown on each campaign slide (its pictures come from them). */
export const SLIDE_GROUPS: Record<HeroSlideId, string | null> = {
  editorial: "apparel",
  deals: null,
  tech: "electronics",
  beauty: "beauty",
};

/** Slide order for the "home-hero" experiment: editorial or deals first. */
export const heroSlideOrder = (variant: "editorial" | "deals"): HeroSlideId[] =>
  variant === "deals" ? ["deals", "editorial", "tech", "beauty"] : [...HERO_SLIDES];

const byPopularity = (a: RetailProduct, b: RetailProduct) =>
  b.popularity - a.popularity || a.id - b.id;

/** The most popular products of a category group that can be bought (slide and tile pictures). */
export function groupPicks(
  products: readonly RetailProduct[],
  group: Pick<CategoryGroup, "categories"> | null | undefined,
  limit = 3
): RetailProduct[] {
  if (!group) return [];
  return products
    .filter((product) => group.categories.includes(product.category) && product.stock > 0)
    .sort(byPopularity)
    .slice(0, limit);
}

export interface CategoryTile {
  group: CategoryGroup;
  count: number;
  previews: RetailProduct[];
}

/** The storefront's category groups with their product counts and three popular products. */
export const categoryTiles = (
  products: readonly RetailProduct[],
  groups: readonly CategoryGroup[]
): CategoryTile[] =>
  groups.map((group) => ({
    group,
    count: products.filter((product) => group.categories.includes(product.category)).length,
    previews: groupPicks(products, group),
  }));

/** The customer's most recent order (null without orders). */
export const latestOrder = <O extends Pick<Order, "createdAt">>(orders: readonly O[]): O | null =>
  [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;

/** Ids → products still sold, in the same order, at most `limit`. */
export const resolveProducts = (
  ids: readonly number[],
  byId: ReadonlyMap<number, RetailProduct>,
  limit = 8
): RetailProduct[] =>
  ids
    .map((id) => byId.get(id))
    .filter((product): product is RetailProduct => product !== undefined)
    .slice(0, limit);
