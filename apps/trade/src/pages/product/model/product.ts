import { fromCents, toCents } from "@nb/platform/lib/money";
import { isSharedCategory } from "@nb/commerce/product";
import { isOpenNow, stockAtBranch, type Branch } from "@nb/commerce/location";
import { productPath, unitPriceFor, type Availability, type Product } from "@/entities/product";
import { SHOP_URL } from "@/shared/config/env";

/** Product page helpers (pure, unit-tested). */

const SCHEMA_AVAILABILITY: Record<Availability, string> = {
  in_stock: "https://schema.org/InStock",
  low_stock: "https://schema.org/LimitedAvailability",
  out_of_stock: "https://schema.org/BackOrder",
};

/** schema.org Product structured data (list price in USD, MOQ as the eligible quantity). */
export function productJsonLd(
  product: Product,
  { url, category }: { url: string; category: string }
) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: product.sku,
    ...(product.barcode ? { gtin: product.barcode } : {}),
    image: product.images.length ? product.images : [product.thumbnail],
    category,
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "USD",
      price: product.price.toFixed(2),
      availability: SCHEMA_AVAILABILITY[product.availability],
      itemCondition: "https://schema.org/NewCondition",
      eligibleQuantity: { "@type": "QuantitativeValue", minValue: product.moq, unitCode: "C62" },
    },
  };
}

interface ProductIndexing {
  noIndex: boolean;
  /** Absolute canonical URL on another storefront (undefined: the page itself is canonical). */
  canonicalUrl?: string;
}

/**
 * Search-engine settings of a product page. Products the Shop also sells (shared categories) are
 * indexed there: the trade page is `noindex` and names the Shop page as canonical, so the two
 * storefronts never compete with duplicate content. Unknown products are not indexed either.
 */
export function productIndexing(
  product: Pick<Product, "id" | "slug" | "category"> | null,
  shopUrl: string = SHOP_URL
): ProductIndexing {
  if (!product) return { noIndex: true };
  if (!isSharedCategory(product.category)) return { noIndex: false };
  return { noIndex: true, canonicalUrl: shopUrl ? `${shopUrl}${productPath(product)}` : undefined };
}

/** Unit price × quantity in USD, calculated in cents. */
export const lineTotal = (product: Pick<Product, "tiers" | "price">, quantity: number) =>
  fromCents(toCents(unitPriceFor(product, quantity)) * quantity);

export interface BranchStock {
  branch: Branch;
  stock: number;
  open: boolean;
  /** Today's opening hours ("07:00-17:00") or null when closed all day. */
  hoursToday: string | null;
}

/** Stock and opening state per branch; the preferred branch first, then by stock. */
export function branchAvailability(
  product: Pick<Product, "id" | "stock">,
  branches: readonly Branch[],
  now: number,
  preferredId: string | null = null
): BranchStock[] {
  const date = new Date(now);
  return branches
    .map((branch) => ({
      branch,
      stock: stockAtBranch(product.id, product.stock, branch.id),
      open: isOpenNow(branch, date),
      hoursToday: branch.hours[date.getDay()] ?? null,
    }))
    .sort(
      (a, b) =>
        Number(b.branch.id === preferredId) - Number(a.branch.id === preferredId) ||
        b.stock - a.stock ||
        a.branch.name.localeCompare(b.branch.name)
    );
}
