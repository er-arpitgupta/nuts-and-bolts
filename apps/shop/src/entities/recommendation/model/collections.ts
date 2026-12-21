import { flashSaleFor, inScope, unitPriceFor, type Promotion } from "@/entities/promotion";
import type { RetailProduct } from "@/entities/product";

/** Merchandising selections: new arrivals, best sellers, trending, deals and brands (pure). */

const DAY = 86_400_000;
/** "New arrivals" are products released in the last 30 days. */
export const NEW_ARRIVAL_DAYS = 30;
/** Popularity halves after this many days in the "trending" score. */
const TRENDING_HALF_LIFE_DAYS = 60;

type Priced = Pick<RetailProduct, "id" | "category" | "price" | "compareAtPrice">;

/** In stock, or not out yet and on pre-order. */
export const isPurchasable = (product: Pick<RetailProduct, "stock" | "preorderDate">) =>
  product.stock > 0 || product.preorderDate !== null;

const byPopularity = (a: RetailProduct, b: RetailProduct) =>
  b.popularity - a.popularity || b.rating - a.rating || a.id - b.id;

const newestFirst = (a: RetailProduct, b: RetailProduct) =>
  b.createdAt.localeCompare(a.createdAt) || a.id - b.id;

/** Released in the last `days` days, or marked new by the catalogue. */
export function isNewArrival(
  product: Pick<RetailProduct, "badges" | "createdAt">,
  now: number,
  days = NEW_ARRIVAL_DAYS
): boolean {
  if (product.badges.includes("new")) return true;
  const age = now - Date.parse(product.createdAt);
  return age >= 0 && age <= days * DAY;
}

/** New arrivals, newest first. */
export const newArrivals = (products: readonly RetailProduct[], now: number, limit = Infinity) =>
  products
    .filter((product) => isNewArrival(product, now))
    .sort(newestFirst)
    .slice(0, limit);

/** Best sellers: by popularity (the catalogue's sales score), then rating. */
export const bestSellers = (products: readonly RetailProduct[], limit = Infinity) =>
  [...products].sort(byPopularity).slice(0, limit);

/** Popular products that are also recent: popularity weighted by how new they are. */
export function trending(products: readonly RetailProduct[], now: number, limit = 8) {
  const score = (product: RetailProduct) => {
    const ageDays = Math.max(now - Date.parse(product.createdAt), 0) / DAY;
    return product.popularity / (1 + ageDays / TRENDING_HALF_LIFE_DAYS);
  };
  return products
    .filter(isPurchasable)
    .map((product) => ({ product, score: score(product) }))
    .sort((a, b) => b.score - a.score || a.product.id - b.product.id)
    .slice(0, limit)
    .map((entry) => entry.product);
}

/**
 * What a product costs today: its price minus any live flash sale (`price`), the price it is
 * reduced from (`compareAt`, null when not reduced) and the saving in percent.
 */
export function livePricing(product: Priced, promotions: readonly Promotion[], now: number) {
  const price = unitPriceFor(product, promotions, now);
  const reference = product.compareAtPrice ?? product.price;
  const compareAt = reference > price ? reference : null;
  return {
    price,
    compareAt,
    percent: compareAt ? Math.round((1 - price / compareAt) * 100) : 0,
    flash: flashSaleFor(product, promotions, now),
  };
}

/**
 * Copies of the products with today's prices (flash sales applied to `price`, `compareAtPrice` and
 * `discountPercent`), so listings filter and sort by what shoppers actually pay. Products without
 * a flash sale are returned as they are.
 */
export function withLivePrices<P extends RetailProduct>(
  products: readonly P[],
  promotions: readonly Promotion[],
  now: number
): P[] {
  return products.map((product) => {
    const { price, compareAt, percent } = livePricing(product, promotions, now);
    return price === product.price
      ? product
      : { ...product, price, compareAtPrice: compareAt, discountPercent: percent };
  });
}

/** On sale today: marked down, or in a live flash sale. */
export const isOnSale = (product: Priced, promotions: readonly Promotion[], now: number) =>
  livePricing(product, promotions, now).percent > 0;

/** Biggest savings first (products that can be bought), for the deals rail. */
export function topDeals(
  products: readonly RetailProduct[],
  promotions: readonly Promotion[],
  now: number,
  limit = 8
) {
  return products
    .filter(isPurchasable)
    .map((product) => ({ product, percent: livePricing(product, promotions, now).percent }))
    .filter((entry) => entry.percent > 0)
    .sort(
      (a, b) =>
        b.percent - a.percent ||
        b.product.popularity - a.product.popularity ||
        a.product.id - b.product.id
    )
    .slice(0, limit)
    .map((entry) => entry.product);
}

/** Products a promotion applies to (a flash sale's categories or products), best sellers first. */
export const promotionProducts = (
  products: readonly RetailProduct[],
  promotion: Pick<Promotion, "categories" | "productIds">,
  limit = Infinity
) =>
  products
    .filter((product) => inScope(promotion, product))
    .sort(byPopularity)
    .slice(0, limit);

/** Upcoming flash sales (active, not started yet), soonest first: the deals page teaser. */
export const upcomingFlashSales = (promotions: readonly Promotion[], now: number) =>
  promotions
    .filter(
      (promotion) =>
        promotion.flash &&
        promotion.active &&
        promotion.startsAt !== null &&
        Date.parse(promotion.startsAt) > now
    )
    .sort((a, b) => Date.parse(a.startsAt!) - Date.parse(b.startsAt!));

/** Brands by the combined popularity of their products (the home page brand strip). */
export function topBrands(products: readonly RetailProduct[], limit = 12) {
  const brands = new Map<string, { brand: string; count: number; score: number }>();
  for (const product of products) {
    if (!product.brand) continue;
    const entry = brands.get(product.brand) ?? { brand: product.brand, count: 0, score: 0 };
    entry.count += 1;
    entry.score += product.popularity;
    brands.set(product.brand, entry);
  }
  return [...brands.values()]
    .sort((a, b) => b.score - a.score || a.brand.localeCompare(b.brand))
    .slice(0, limit)
    .map(({ brand, count }) => ({ brand, count }));
}

/**
 * "Featured" order for browsing: products that can be bought first, then a merchandising blend of
 * popularity, freshness and markdown.
 */
export function featuredOrder<P extends RetailProduct>(products: readonly P[]): P[] {
  const score = (product: P) =>
    product.popularity + (product.badges.includes("new") ? 150 : 0) + product.discountPercent * 4;
  return [...products].sort(
    (a, b) =>
      Number(isPurchasable(b)) - Number(isPurchasable(a)) || score(b) - score(a) || a.id - b.id
  );
}
