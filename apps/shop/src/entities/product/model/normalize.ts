import {
  normalizeBase,
  relatedProducts as relatedBase,
  type RawProduct,
} from "@nb/commerce/product";
import type { ColorOption, ProductBadge, ProductVariant, RetailProduct } from "./types";

export { LEAD_TIME_DAYS, findProduct, productPath } from "@nb/commerce/product";

/** Markdowns below this are ignored, so "sale" means a real saving. */
export const MIN_SALE_PERCENT = 10;
const DEFAULT_MAX_PER_ORDER = 10;

const APPAREL = new Set(["mens-shirts", "tops", "womens-dresses"]);
const SHOES = new Set(["mens-shoes", "womens-shoes"]);
const COLOR_ONLY = new Set([
  "mens-watches",
  "womens-watches",
  "womens-bags",
  "womens-jewellery",
  "sunglasses",
  "smartphones",
  "tablets",
  "laptops",
  "mobile-accessories",
]);
const AGE_RESTRICTED = new Set(["motorcycle", "vehicle"]);
const SUBSCRIBABLE = new Set(["beauty", "skin-care"]);
const PREORDER_CATEGORIES = new Set(["smartphones", "laptops", "tablets", "mobile-accessories"]);

export const APPAREL_SIZES = ["XS", "S", "M", "L", "XL"];
const SHOE_SIZES = ["37", "38", "39", "40", "41", "42", "43", "44"];

/** The colour palette options are drawn from (labels: `product.color.<id>`). */
export const COLORS: ColorOption[] = [
  { id: "black", hex: "#111827" },
  { id: "white", hex: "#f9fafb" },
  { id: "grey", hex: "#9ca3af" },
  { id: "navy", hex: "#1e3a8a" },
  { id: "blue", hex: "#3b82f6" },
  { id: "red", hex: "#dc2626" },
  { id: "pink", hex: "#f472b6" },
  { id: "green", hex: "#16a34a" },
  { id: "beige", hex: "#d6c7a1" },
  { id: "brown", hex: "#8b5e34" },
  { id: "gold", hex: "#d4a017" },
  { id: "silver", hex: "#c0c4cc" },
];

/** Small deterministic hash, so the same product always gets the same derived data. */
function hash(value: number, salt = 0): number {
  let x = (value * 2654435761 + salt * 40503) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2246822507) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function colorsFor(id: number, category: string): ColorOption[] {
  if (!APPAREL.has(category) && !SHOES.has(category) && !COLOR_ONLY.has(category)) return [];
  const count = 2 + (hash(id, 1) % 3);
  const start = hash(id, 2) % COLORS.length;
  return Array.from({ length: count }, (_, index) => COLORS[(start + index * 5) % COLORS.length]!);
}

function sizesFor(category: string): string[] {
  if (APPAREL.has(category)) return APPAREL_SIZES;
  if (SHOES.has(category)) return SHOE_SIZES;
  return [];
}

/** The colour and size options a product gets (deterministic from its id and category). */
export const optionsFor = (id: number, category: string) => ({
  colors: colorsFor(id, category),
  sizes: sizesFor(category),
});

/** Variant id of a colour and size choice (`null` parts for products without that option). */
export const variantId = (productId: number, color: string | null, size: string | null) =>
  [productId, color ?? "-", size ?? "-"].join(":");

/** Splits the product's stock over its variants; a few combinations are sold out. */
function buildVariants(
  id: number,
  sku: string,
  stock: number,
  colors: readonly ColorOption[],
  sizes: readonly string[]
): ProductVariant[] {
  const colorIds: Array<string | null> = colors.length ? colors.map((color) => color.id) : [null];
  const sizeIds: Array<string | null> = sizes.length ? [...sizes] : [null];
  if (colorIds[0] === null && sizeIds[0] === null) return [];
  const combos = colorIds.flatMap((color) => sizeIds.map((size) => ({ color, size })));
  const weights = combos.map((_, index) =>
    hash(id, 10 + index) % 5 === 0 ? 0 : 1 + (hash(id, 30 + index) % 4)
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  return combos.map(({ color, size }, index) => ({
    id: variantId(id, color, size),
    sku: [sku, color?.slice(0, 3).toUpperCase(), size].filter(Boolean).join("-"),
    color,
    size,
    stock: Math.floor((stock * weights[index]!) / total),
  }));
}

/** DummyJSON record → Shop product (prices, ratings, options and merchandising flags). */
export function normalizeRetailProduct(raw: RawProduct): RetailProduct {
  const base = normalizeBase(raw);
  const id = base.id;
  const listPrice = base.price;
  const discount = Math.round(Number(raw.discountPercentage) || 0);
  const onSale = discount >= MIN_SALE_PERCENT;
  const price = onSale ? round2(listPrice * (1 - discount / 100)) : listPrice;
  const reviews = (raw.reviews ?? []).map((review) => ({
    rating: Math.min(Math.max(Math.round(Number(review.rating) || 0), 1), 5),
    comment: String(review.comment ?? ""),
    date: String(review.date ?? base.createdAt),
    reviewerName: String(review.reviewerName ?? ""),
  }));
  const rating = Math.round((Number(raw.rating) || 0) * 10) / 10;
  const colors = colorsFor(id, base.category);
  const sizes = sizesFor(base.category);
  // Release dates spread over the second half of 2026, so "new arrivals" and "newest" mean something.
  const age = hash(id, 3) % 180;
  const createdAt = new Date(Date.UTC(2026, 11, 1) - age * 86_400_000).toISOString();
  const bestseller = hash(id, 4) % 100 < 15;
  const preorderDate =
    base.stock === 0 && PREORDER_CATEGORIES.has(base.category)
      ? new Date(Date.UTC(2027, 0, 15 + (hash(id, 5) % 45))).toISOString()
      : null;
  const badges: ProductBadge[] = [];
  if (preorderDate) badges.push("preorder");
  if (onSale) badges.push("sale");
  if (age < 30) badges.push("new");
  if (bestseller) badges.push("bestseller");
  if (base.availability === "low_stock") badges.push("limited");

  return {
    ...base,
    price,
    createdAt,
    compareAtPrice: onSale ? listPrice : null,
    discountPercent: onSale ? discount : 0,
    rating,
    reviewCount: reviews.length + (hash(id, 6) % 240),
    reviews,
    maxPerOrder: AGE_RESTRICTED.has(base.category) ? 1 : DEFAULT_MAX_PER_ORDER,
    colors,
    sizes,
    variants: buildVariants(id, base.sku, base.stock, colors, sizes),
    badges,
    popularity: Math.round(rating * 100 + (hash(id, 7) % 400) + (bestseller ? 500 : 0)),
    preorderDate,
    ageRestricted: AGE_RESTRICTED.has(base.category),
    subscribable: SUBSCRIBABLE.has(base.category),
    freeReturns: base.returnWindow.kind !== "none",
    sizeGuide: APPAREL.has(base.category) ? "apparel" : SHOES.has(base.category) ? "shoes" : null,
  };
}

/** The variant for a colour and size choice (null while the choice is incomplete). */
export function findVariant(
  product: Pick<RetailProduct, "variants">,
  color: string | null,
  size: string | null
): ProductVariant | null {
  return (
    product.variants.find(
      (variant) =>
        (variant.color ?? null) === (color ?? null) && (variant.size ?? null) === (size ?? null)
    ) ?? null
  );
}

/** Units available for a choice: the variant's stock, or the product's when it has no options. */
export const stockFor = (product: RetailProduct, variantId: string | null) =>
  variantId === null
    ? product.stock
    : (product.variants.find((variant) => variant.id === variantId)?.stock ?? 0);

/** "Navy / M" style label of a variant (colour labels come from the caller). */
export function variantLabel(
  variant: Pick<ProductVariant, "color" | "size"> | null | undefined,
  colorLabel: (id: string) => string
): string | null {
  if (!variant) return null;
  return (
    [variant.color ? colorLabel(variant.color) : null, variant.size].filter(Boolean).join(" / ") ||
    null
  );
}

/** Same category first, then same brand; ties go to the better rated, more popular product. */
export const relatedProducts = (
  products: readonly RetailProduct[],
  product: RetailProduct,
  limit = 8
) =>
  relatedBase(
    products,
    product,
    limit,
    (a, b) => b.rating - a.rating || b.popularity - a.popularity
  );
