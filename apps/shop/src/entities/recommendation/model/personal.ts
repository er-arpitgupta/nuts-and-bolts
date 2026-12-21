import { groupOfCategory, type RetailProduct } from "@/entities/product";
import { bestSellers, isPurchasable } from "./collections";

/** "Recommended for you": a ranking from what the shopper viewed, saved and bought (pure). */

/** What the shopper did on this device or account, most recent first. */
interface ShopperSignals {
  recentlyViewed: readonly number[];
  wishlist: readonly number[];
  purchased: readonly number[];
}

export const hasSignals = (signals: ShopperSignals) =>
  signals.recentlyViewed.length + signals.wishlist.length + signals.purchased.length > 0;

/** How much a signal says about the shopper's taste; views count less the older they are. */
const WEIGHT = { purchased: 3, wishlist: 2.5, viewed: 2 };
const VIEW_DECAY = 0.85;

interface InterestProfile {
  categories: Map<string, number>;
  groups: Map<string, number>;
  brands: Map<string, number>;
}

/** Interest per category, category group and brand, from the shopper's signals. */
export function interestProfile(
  signals: ShopperSignals,
  byId: ReadonlyMap<number, RetailProduct>
): InterestProfile {
  const profile: InterestProfile = { categories: new Map(), groups: new Map(), brands: new Map() };
  const add = (map: Map<string, number>, key: string | null | undefined, weight: number) => {
    if (key) map.set(key, (map.get(key) ?? 0) + weight);
  };
  const record = (id: number, weight: number) => {
    const product = byId.get(id);
    if (!product) return;
    add(profile.categories, product.category, weight);
    add(profile.groups, groupOfCategory(product.category)?.id, weight);
    add(profile.brands, product.brand, weight);
  };
  signals.purchased.forEach((id) => record(id, WEIGHT.purchased));
  signals.wishlist.forEach((id) => record(id, WEIGHT.wishlist));
  signals.recentlyViewed.forEach((id, index) => record(id, WEIGHT.viewed * VIEW_DECAY ** index));
  return profile;
}

/** How well a product matches the profile (0 = no shared category, group or brand). */
export function affinity(product: RetailProduct, profile: InterestProfile): number {
  return (
    (profile.categories.get(product.category) ?? 0) +
    0.5 * (profile.groups.get(groupOfCategory(product.category)?.id ?? "") ?? 0) +
    0.8 * (product.brand ? (profile.brands.get(product.brand) ?? 0) : 0)
  );
}

interface Recommendations {
  products: RetailProduct[];
  /** False when there was nothing to go on and the list is the best sellers. */
  personalised: boolean;
}

/**
 * Products the shopper is likely to want: matching categories, groups and brands of what they
 * viewed, saved and bought, better rated and more popular first, at most `perCategory` per
 * category so the list stays varied. Products they already know (viewed, saved, bought, or in
 * `exclude`) and products that cannot be bought are left out. Free slots are filled with best
 * sellers; without any signal the list is the best sellers.
 */
export function recommendFor(
  products: readonly RetailProduct[],
  signals: ShopperSignals,
  {
    limit = 8,
    perCategory = 3,
    exclude = [],
  }: { limit?: number; perCategory?: number; exclude?: readonly number[] } = {}
): Recommendations {
  const known = new Set([
    ...signals.recentlyViewed,
    ...signals.wishlist,
    ...signals.purchased,
    ...exclude,
  ]);
  const candidates = products.filter((product) => !known.has(product.id) && isPurchasable(product));
  if (!hasSignals(signals))
    return { products: bestSellers(candidates, limit), personalised: false };

  const byId = new Map(products.map((product) => [product.id, product]));
  const profile = interestProfile(signals, byId);
  const maxPopularity = Math.max(...products.map((product) => product.popularity), 1);
  const quality = (product: RetailProduct) =>
    (product.rating / 5) * 0.5 + (product.popularity / maxPopularity) * 0.5;

  const ranked = candidates
    .map((product) => ({ product, match: affinity(product, profile) }))
    .filter((entry) => entry.match > 0)
    .sort(
      (a, b) =>
        b.match + quality(b.product) - (a.match + quality(a.product)) || a.product.id - b.product.id
    );

  const picked: RetailProduct[] = [];
  const perCategoryCount = new Map<string, number>();
  for (const { product } of ranked) {
    if (picked.length >= limit) break;
    const count = perCategoryCount.get(product.category) ?? 0;
    if (count >= perCategory) continue;
    perCategoryCount.set(product.category, count + 1);
    picked.push(product);
  }
  const personalised = picked.length > 0;
  if (picked.length < limit) {
    const chosen = new Set(picked.map((product) => product.id));
    for (const product of bestSellers(candidates)) {
      if (picked.length >= limit) break;
      if (!chosen.has(product.id)) picked.push(product);
    }
  }
  return { products: picked, personalised };
}
