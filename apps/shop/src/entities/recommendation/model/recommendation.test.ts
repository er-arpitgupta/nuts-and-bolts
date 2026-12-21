import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { normalizeRetailProduct, type RetailProduct } from "@/entities/product";
import { demoPromotions, type Promotion } from "@/entities/promotion";
import type { Order } from "@/entities/order";
import {
  bestSellers,
  featuredOrder,
  isNewArrival,
  isOnSale,
  isPurchasable,
  livePricing,
  newArrivals,
  promotionProducts,
  topBrands,
  topDeals,
  trending,
  upcomingFlashSales,
  withLivePrices,
} from "./collections";
import { affinity, hasSignals, interestProfile, recommendFor } from "./personal";
import { purchasedProductIds } from "./purchases";
import { COMPLEMENTS, alsoViewed, boughtTogether } from "./related";
import { didYouMean, editDistance, popularSearches, vocabulary } from "./search";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);
const byId = new Map(products.map((product) => [product.id, product]));
const product = (id: number) => byId.get(id)!;
const NOW = Date.UTC(2026, 11, 17, 10);
const promotions = demoPromotions(NOW);
const DAY = 86_400_000;

describe("collections", () => {
  it("knows what can be bought and what is new", () => {
    expect(isPurchasable({ stock: 0, preorderDate: null })).toBe(false);
    expect(isPurchasable({ stock: 0, preorderDate: "2027-01-20" })).toBe(true);
    expect(isNewArrival({ badges: ["new"], createdAt: "2020-01-01" }, NOW)).toBe(true);
    expect(
      isNewArrival({ badges: [], createdAt: new Date(NOW - 5 * DAY).toISOString() }, NOW)
    ).toBe(true);
    expect(
      isNewArrival({ badges: [], createdAt: new Date(NOW - 45 * DAY).toISOString() }, NOW)
    ).toBe(false);
    expect(isNewArrival({ badges: [], createdAt: new Date(NOW + DAY).toISOString() }, NOW)).toBe(
      false
    );
  });

  it("lists new arrivals newest first and best sellers by popularity", () => {
    const fresh = newArrivals(products, NOW);
    expect(fresh.length).toBeGreaterThan(0);
    expect(fresh[0]!.createdAt >= fresh.at(-1)!.createdAt).toBe(true);
    expect(newArrivals(products, NOW, 3)).toHaveLength(3);
    const best = bestSellers(products, 10);
    expect(best).toHaveLength(10);
    expect(best[0]!.popularity).toBeGreaterThanOrEqual(best[9]!.popularity);
  });

  it("ranks trending products by popularity and freshness, purchasable only", () => {
    const list = trending(products, NOW, 5);
    expect(list).toHaveLength(5);
    expect(list.every(isPurchasable)).toBe(true);
    const old = { ...product(85), id: 9001, popularity: 1000, createdAt: "2025-01-01T00:00:00Z" };
    const fresh = {
      ...product(85),
      id: 9002,
      popularity: 900,
      createdAt: new Date(NOW).toISOString(),
    };
    expect(trending([old, fresh], NOW, 1)[0]!.id).toBe(9002);
  });

  it("prices products with live flash sales", () => {
    const phone = products.find((item) => item.category === "smartphones" && item.stock > 0)!;
    const pricing = livePricing(phone, promotions, NOW);
    expect(pricing.flash?.id).toBe("flash-phones");
    expect(pricing.price).toBeLessThan(phone.price);
    expect(pricing.percent).toBeGreaterThan(0);
    const frame = product(1);
    const plain = livePricing(frame, [], NOW);
    expect(plain.flash).toBeNull();
    expect(plain.price).toBe(frame.price);
    const [priced] = withLivePrices([phone], promotions, NOW);
    expect(priced).not.toBe(phone);
    expect(priced!.price).toBe(pricing.price);
    expect(priced!.discountPercent).toBe(pricing.percent);
    expect(withLivePrices([frame], [], NOW)[0]).toBe(frame);
    expect(isOnSale(phone, promotions, NOW)).toBe(true);
    const unsold = products.find(
      (item) => item.discountPercent === 0 && item.category === "laptops"
    );
    if (unsold) expect(isOnSale(unsold, [], NOW)).toBe(false);
  });

  it("picks the deepest deals, a flash sale's products and the upcoming sale", () => {
    const deals = topDeals(products, promotions, NOW, 6);
    expect(deals).toHaveLength(6);
    const percents = deals.map((item) => livePricing(item, promotions, NOW).percent);
    expect(percents).toEqual([...percents].sort((a, b) => b - a));
    const watches = promotionProducts(
      products,
      promotions.find((p) => p.id === "flash-watches")!
    );
    expect(watches.every((item) => item.category.endsWith("watches"))).toBe(true);
    expect(promotionProducts(products, { categories: [], productIds: [85] }, 1)).toHaveLength(1);
    expect(upcomingFlashSales(promotions, NOW).map((promotion) => promotion.id)).toEqual([
      "flash-weekend",
    ]);
    const inactive: Promotion = {
      ...promotions.find((p) => p.id === "flash-weekend")!,
      active: false,
    };
    expect(upcomingFlashSales([inactive], NOW)).toEqual([]);
  });

  it("ranks brands and orders the featured list", () => {
    const brands = topBrands(products, 5);
    expect(brands).toHaveLength(5);
    expect(brands.every((entry) => entry.count > 0)).toBe(true);
    const featured = featuredOrder(products);
    expect(featured).toHaveLength(products.length);
    // Products that cannot be bought go last.
    const firstUnavailable = featured.findIndex((item) => !isPurchasable(item));
    expect(featured.slice(firstUnavailable).every((item) => !isPurchasable(item))).toBe(true);
  });
});

describe("recommended for you", () => {
  const order = (status: Order["status"], ids: number[], createdAt: string) =>
    ({
      status,
      createdAt,
      lines: ids.map((productId) => ({ productId, gift: false })),
    }) as unknown as Order;

  it("collects bought products, most recent first, without cancelled orders or gifts", () => {
    const orders = [
      order("delivered", [85, 100], "2026-11-01T00:00:00Z"),
      order("cancelled", [1], "2026-12-01T00:00:00Z"),
      order("shipped", [124, 85], "2026-12-10T00:00:00Z"),
      {
        ...order("processing", [2], "2026-12-12T00:00:00Z"),
        lines: [{ productId: 118, gift: true }],
      } as unknown as Order,
    ];
    expect(purchasedProductIds(orders)).toEqual([124, 85, 100]);
  });

  it("falls back to best sellers without signals", () => {
    const empty = { recentlyViewed: [], wishlist: [], purchased: [] };
    expect(hasSignals(empty)).toBe(false);
    const result = recommendFor(products, empty, { limit: 4 });
    expect(result.personalised).toBe(false);
    expect(result.products.map((item) => item.id)).toEqual(
      bestSellers(products.filter(isPurchasable), 4).map((item) => item.id)
    );
  });

  it("recommends related categories and brands, leaving out what the shopper knows", () => {
    const signals = { recentlyViewed: [85, 88], wishlist: [100], purchased: [124] };
    const profile = interestProfile(signals, byId);
    expect(profile.categories.get("mens-shirts")).toBeGreaterThan(0);
    expect(profile.groups.get("apparel")).toBeGreaterThan(0);
    expect(affinity(product(86), profile)).toBeGreaterThan(affinity(product(1), profile));
    const result = recommendFor(products, signals, { limit: 8, perCategory: 2, exclude: [87] });
    expect(result.personalised).toBe(true);
    expect(result.products).toHaveLength(8);
    const ids = result.products.map((item) => item.id);
    for (const known of [85, 88, 100, 124, 87]) expect(ids).not.toContain(known);
    const perCategory = new Map<string, number>();
    for (const item of result.products.slice(0, 4))
      perCategory.set(item.category, (perCategory.get(item.category) ?? 0) + 1);
    expect(Math.max(...perCategory.values())).toBeLessThanOrEqual(2);
  });

  it("ignores ids that are no longer sold", () => {
    const result = recommendFor(products, {
      recentlyViewed: [99_999],
      wishlist: [],
      purchased: [],
    });
    expect(result.personalised).toBe(false);
    expect(result.products).toHaveLength(8);
  });
});

describe("product page suggestions", () => {
  it("finds products shoppers compare: same group, similar price", () => {
    const shirt = product(85);
    const list = alsoViewed(products, shirt, { limit: 6, exclude: [86] });
    expect(list.length).toBeGreaterThan(0);
    expect(list.map((item) => item.id)).not.toContain(85);
    expect(list.map((item) => item.id)).not.toContain(86);
  });

  it("suggests complementary products from different categories within budget", () => {
    const phone = products.find((item) => item.category === "smartphones" && item.stock > 0)!;
    const bundle = boughtTogether(products, phone, 2);
    expect(bundle.length).toBeGreaterThan(0);
    expect(bundle.every((item) => COMPLEMENTS.smartphones!.includes(item.category))).toBe(true);
    expect(new Set(bundle.map((item) => item.category)).size).toBe(bundle.length);
    const shirt = product(85);
    expect(
      boughtTogether(products, shirt, 3).every(
        (item) => item.price <= Math.max(shirt.price * 1.5, 40)
      )
    ).toBe(true);
    const unknown: RetailProduct = { ...shirt, category: "unknown" };
    expect(boughtTogether(products, unknown)).toEqual([]);
  });
});

describe("search help", () => {
  it("measures edit distance with a cut-off", () => {
    expect(editDistance("phone", "phone")).toBe(0);
    expect(editDistance("phnoe", "phone")).toBe(2);
    expect(editDistance("lapto", "laptop")).toBe(1);
    expect(editDistance("a", "abcdef")).toBe(3);
    expect(editDistance("abcdef", "uvwxyz")).toBe(3);
  });

  it("suggests a corrected search that finds products", () => {
    expect(vocabulary(products).get("laptop")).toBeGreaterThan(0);
    expect(vocabulary(products)).toBe(vocabulary(products));
    expect(didYouMean(products, "lpatop")).toBe("laptop");
    expect(didYouMean(products, "iphnoe")).toBe("iphone");
    expect(didYouMean(products, "wach")).toBe("watch");
    expect(didYouMean(products, "laptop")).toBeNull();
    expect(didYouMean(products, "zzqqxx")).toBeNull();
    expect(didYouMean(products, "")).toBeNull();
  });

  it("offers popular searches that find something", () => {
    const terms = popularSearches(products, 4);
    expect(terms).toHaveLength(4);
    expect(terms).toContain("iphone");
  });
});
