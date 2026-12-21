import { slugify } from "@nb/platform/lib/slug";
import type { Availability, BaseProduct, Duration, LeadTime, RawProduct } from "./types";

const LOW_STOCK_THRESHOLD = 10;

/** "3 months warranty" → { kind: "period", value: 3, unit: "month" } */
export function parseDuration(text: string | undefined): Duration {
  const value = String(text ?? "").toLowerCase();
  if (!value || value.startsWith("no ")) return { kind: "none" };
  if (value.includes("lifetime")) return { kind: "lifetime" };
  const match = /(\d+)\s*(day|week|month|year)/.exec(value);
  if (!match) return { kind: "none" };
  return {
    kind: "period",
    value: Number(match[1]),
    unit: match[2] as "day" | "week" | "month" | "year",
  };
}

export function parseLeadTime(text: string | undefined): LeadTime {
  const value = String(text ?? "").toLowerCase();
  if (value.includes("overnight")) return "overnight";
  if (value.includes("1-2")) return "1-2d";
  if (value.includes("3-5")) return "3-5d";
  if (value.includes("2 week")) return "2w";
  if (value.includes("1 week")) return "1w";
  if (value.includes("month")) return "1m";
  return "3-5d";
}

/** Business days until dispatch, used for delivery estimates. */
export const LEAD_TIME_DAYS: Record<LeadTime, number> = {
  overnight: 1,
  "1-2d": 2,
  "3-5d": 5,
  "1w": 7,
  "2w": 14,
  "1m": 30,
};

export const availabilityFor = (stock: number): Availability =>
  stock <= 0 ? "out_of_stock" : stock < LOW_STOCK_THRESHOLD ? "low_stock" : "in_stock";

/** The channel-neutral part of a DummyJSON record; each channel adds its own fields. */
export function normalizeBase(raw: RawProduct): BaseProduct {
  const title = String(raw.title ?? "").trim();
  const stock = Math.max(Math.floor(Number(raw.stock) || 0), 0);
  return {
    id: Number(raw.id),
    title,
    slug: slugify(title),
    sku: String(raw.sku ?? `SKU-${String(raw.id).padStart(5, "0")}`).toUpperCase(),
    brand: raw.brand?.trim() || null,
    description: String(raw.description ?? "").trim(),
    category: slugify(raw.category ?? "other") || "other",
    price: Math.round((Number(raw.price) || 0) * 100) / 100,
    stock,
    availability: availabilityFor(stock),
    thumbnail: raw.thumbnail ?? raw.images?.[0] ?? "",
    images: raw.images?.length ? raw.images : raw.thumbnail ? [raw.thumbnail] : [],
    tags: (raw.tags ?? []).map(String),
    weightKg: Number.isFinite(raw.weight) ? Number(raw.weight) : null,
    dimensionsCm: raw.dimensions ?? null,
    warranty: parseDuration(raw.warrantyInformation),
    returnWindow: parseDuration(raw.returnPolicy),
    leadTime: parseLeadTime(raw.shippingInformation),
    barcode: raw.meta?.barcode ?? null,
    createdAt: raw.meta?.createdAt ?? new Date(0).toISOString(),
  };
}

/** Finds a product by numeric id (or a numeric string) or by slug. */
export function findProduct<P extends BaseProduct>(
  products: readonly P[],
  idOrSlug: unknown
): P | null {
  if (!products.length || idOrSlug === undefined || idOrSlug === null) return null;
  const value = String(idOrSlug);
  if (/^\d+$/.test(value)) return products.find((product) => product.id === Number(value)) ?? null;
  const slug = slugify(value);
  return products.find((product) => product.slug === slug) ?? null;
}

export function findBySku<P extends BaseProduct>(products: readonly P[], sku: string): P | null {
  const target = String(sku ?? "")
    .trim()
    .toUpperCase();
  return target ? (products.find((product) => product.sku === target) ?? null) : null;
}

/**
 * Products from the same category first, then the same brand; never the product itself. Ties are
 * broken by `tieBreak` (e.g. rating in the shop), then by id.
 */
export function relatedProducts<P extends BaseProduct>(
  products: readonly P[],
  product: P,
  limit = 8,
  tieBreak: (a: P, b: P) => number = () => 0
): P[] {
  const score = (candidate: P) =>
    (candidate.category === product.category ? 2 : 0) +
    (candidate.brand && candidate.brand === product.brand ? 1 : 0);
  return products
    .filter((candidate) => candidate.id !== product.id && score(candidate) > 0)
    .sort((a, b) => score(b) - score(a) || tieBreak(a, b) || a.id - b.id)
    .slice(0, limit);
}

export const productPath = (product: Pick<BaseProduct, "id" | "slug">) =>
  `/product/${product.id}/${product.slug}`;
