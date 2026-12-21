/** The two storefronts of Nuts & Bolts. */
export type Channel = "trade" | "shop";

/** Food service and HoReCa supplies: sold to businesses only. */
const TRADE_ONLY = ["groceries", "kitchen-accessories"];
/** Sold in both storefronts, with the same product id and slug. */
const SHARED = [
  "laptops",
  "smartphones",
  "tablets",
  "mobile-accessories",
  "furniture",
  "home-decoration",
  "sports-accessories",
];
/** Fashion, beauty, luxury and personal vehicles: sold to consumers only. */
const SHOP_ONLY = [
  "mens-shirts",
  "tops",
  "womens-dresses",
  "mens-shoes",
  "womens-shoes",
  "womens-bags",
  "womens-jewellery",
  "sunglasses",
  "mens-watches",
  "womens-watches",
  "beauty",
  "fragrances",
  "skin-care",
  "motorcycle",
  "vehicle",
];

/** Category slugs each channel sells (Trade 9 categories / 122 products, Shop 22 / 137). */
export const CHANNEL_CATEGORIES: Record<Channel, readonly string[]> = {
  trade: [...TRADE_ONLY, ...SHARED],
  shop: [...SHARED, ...SHOP_ONLY],
};

export const sellsCategory = (channel: Channel, category: string | null | undefined) =>
  Boolean(category) && CHANNEL_CATEGORIES[channel].includes(category!);

/** Sold by both storefronts: the Shop page is canonical, the Trade page is `noindex`. */
export const isSharedCategory = (category: string) => SHARED.includes(category);
