import { groupOfCategory, type RetailProduct } from "@/entities/product";
import { isPurchasable } from "./collections";

/** "Customers also viewed" and "Frequently bought together" for the product page (pure). */

/** Categories whose products go well with a category's (accessories, the rest of the outfit…). */
export const COMPLEMENTS: Readonly<Record<string, readonly string[]>> = {
  smartphones: ["mobile-accessories", "tablets"],
  laptops: ["mobile-accessories", "tablets"],
  tablets: ["mobile-accessories", "laptops"],
  "mobile-accessories": ["smartphones", "tablets"],
  furniture: ["home-decoration"],
  "home-decoration": ["furniture"],
  "sports-accessories": ["sunglasses", "mens-watches"],
  "mens-shirts": ["mens-shoes", "mens-watches", "sunglasses"],
  "mens-shoes": ["mens-shirts", "mens-watches"],
  "mens-watches": ["mens-shirts", "sunglasses"],
  tops: ["womens-jewellery", "womens-bags", "womens-shoes"],
  "womens-dresses": ["womens-shoes", "womens-bags", "womens-jewellery"],
  "womens-shoes": ["womens-dresses", "womens-bags"],
  "womens-bags": ["womens-jewellery", "sunglasses"],
  "womens-jewellery": ["womens-watches", "womens-bags"],
  "womens-watches": ["womens-jewellery", "womens-bags"],
  sunglasses: ["womens-bags", "mens-watches"],
  beauty: ["skin-care", "fragrances"],
  fragrances: ["beauty", "skin-care"],
  "skin-care": ["beauty", "fragrances"],
  motorcycle: ["sunglasses", "mobile-accessories"],
  vehicle: ["mobile-accessories", "sunglasses"],
};

/** 1 for the same price, falling to 0 at four times (or a quarter of) the price. */
function priceCloseness(a: number, b: number): number {
  if (a <= 0 || b <= 0) return 0;
  return Math.max(1 - Math.abs(Math.log(a / b)) / Math.log(4), 0);
}

/**
 * Products shoppers compare with this one: the same category group at a similar price, better
 * rated first. `exclude` keeps out products shown elsewhere on the page (e.g. related products).
 */
export function alsoViewed(
  products: readonly RetailProduct[],
  product: RetailProduct,
  { limit = 8, exclude = [] }: { limit?: number; exclude?: readonly number[] } = {}
): RetailProduct[] {
  const skip = new Set([product.id, ...exclude]);
  const group = groupOfCategory(product.category)?.id ?? null;
  const score = (candidate: RetailProduct) =>
    (candidate.category === product.category ? 1 : 0) +
    (group !== null && groupOfCategory(candidate.category)?.id === group ? 1.5 : 0) +
    priceCloseness(candidate.price, product.price) * 1.5 +
    candidate.rating / 10;
  return products
    .filter((candidate) => !skip.has(candidate.id) && isPurchasable(candidate))
    .map((candidate) => ({ candidate, score: score(candidate) }))
    .filter((entry) => entry.score >= 1.5)
    .sort((a, b) => b.score - a.score || a.candidate.id - b.candidate.id)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

/** Bundle items can go straight to the cart: no options to choose, no age check, in stock. */
const easyToAdd = (product: RetailProduct) =>
  product.variants.length === 0 && !product.ageRestricted && product.stock > 0;

/**
 * "Frequently bought together": the best match from each complementary category (products without
 * options first, then better rated and more popular), up to `limit` products from different
 * categories. Add-ons stay within budget: at most 1.5 times the product's price (or $40).
 */
export function boughtTogether(
  products: readonly RetailProduct[],
  product: RetailProduct,
  limit = 2
): RetailProduct[] {
  const budget = Math.max(product.price * 1.5, 40);
  const score = (candidate: RetailProduct) =>
    (easyToAdd(candidate) ? 4 : 0) + candidate.rating / 5 + candidate.popularity / 5000;
  const best = (category: string) =>
    products
      .filter(
        (candidate) =>
          candidate.category === category &&
          candidate.id !== product.id &&
          candidate.stock > 0 &&
          !candidate.ageRestricted &&
          candidate.price <= budget
      )
      .sort((a, b) => score(b) - score(a) || a.id - b.id)[0];
  const picks: RetailProduct[] = [];
  for (const category of COMPLEMENTS[product.category] ?? []) {
    if (picks.length >= limit) break;
    const pick = best(category);
    if (pick) picks.push(pick);
  }
  return picks;
}
