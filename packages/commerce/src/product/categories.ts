import type { LucideIcon } from "lucide-react";
import { Car, Dumbbell, Gem, Laptop, Shirt, ShoppingBasket, Sofa, Sparkles } from "lucide-react";

export interface CategoryGroup {
  id: string;
  icon: LucideIcon;
  categories: string[];
}

/**
 * Top-level navigation groups for the 24 catalogue categories. Labels are translated with
 * `catalog.group.<id>` and `catalog.category.<slug>`.
 */
export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    id: "electronics",
    icon: Laptop,
    categories: ["laptops", "smartphones", "tablets", "mobile-accessories"],
  },
  {
    id: "home",
    icon: Sofa,
    categories: ["furniture", "home-decoration", "kitchen-accessories"],
  },
  {
    id: "apparel",
    icon: Shirt,
    categories: ["mens-shirts", "tops", "womens-dresses", "mens-shoes", "womens-shoes"],
  },
  {
    id: "accessories",
    icon: Gem,
    categories: ["mens-watches", "womens-watches", "womens-bags", "womens-jewellery", "sunglasses"],
  },
  { id: "beauty", icon: Sparkles, categories: ["beauty", "fragrances", "skin-care"] },
  { id: "grocery", icon: ShoppingBasket, categories: ["groceries"] },
  { id: "automotive", icon: Car, categories: ["motorcycle", "vehicle"] },
  { id: "sports", icon: Dumbbell, categories: ["sports-accessories"] },
];

export const ALL_CATEGORIES = CATEGORY_GROUPS.flatMap((group) => group.categories);

/**
 * The navigation groups of a channel: every group keeps only the categories the channel sells,
 * and groups left empty are dropped (e.g. the trade catalogue has no fashion).
 */
export function groupsFor(categories: readonly string[]): CategoryGroup[] {
  const sold = new Set(categories);
  return CATEGORY_GROUPS.map((group) => ({
    ...group,
    categories: group.categories.filter((slug) => sold.has(slug)),
  })).filter((group) => group.categories.length > 0);
}

export const groupOfCategory = (slug: string, groups: readonly CategoryGroup[] = CATEGORY_GROUPS) =>
  groups.find((group) => group.categories.includes(slug)) ?? null;

export const categoryPath = (slug: string) => `/category/${slug}`;
