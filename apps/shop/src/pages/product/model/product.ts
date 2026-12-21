import type { Duration, RetailProduct } from "@/entities/product";
import type { ReviewEntry } from "@/entities/review";

/** Product page helpers: structured data (pure, unit-tested). */

const SCHEMA = "https://schema.org/";
const DAYS: Record<"day" | "week" | "month" | "year", number> = {
  day: 1,
  week: 7,
  month: 30,
  year: 365,
};

/** schema.org availability of an offer. */
export function schemaAvailability(
  product: Pick<RetailProduct, "preorderDate" | "availability">
): string {
  if (product.preorderDate) return `${SCHEMA}PreOrder`;
  if (product.availability === "out_of_stock") return `${SCHEMA}OutOfStock`;
  return product.availability === "low_stock" ? `${SCHEMA}LimitedAvailability` : `${SCHEMA}InStock`;
}

/** schema.org MerchantReturnPolicy for a return window. */
export function returnPolicy(window: Duration, freeReturns: boolean) {
  if (window.kind === "none")
    return {
      "@type": "MerchantReturnPolicy",
      returnPolicyCategory: `${SCHEMA}MerchantReturnNotPermitted`,
    };
  const fees = freeReturns ? `${SCHEMA}FreeReturn` : `${SCHEMA}ReturnShippingFees`;
  if (window.kind === "lifetime")
    return {
      "@type": "MerchantReturnPolicy",
      returnPolicyCategory: `${SCHEMA}MerchantReturnUnlimitedWindow`,
      returnFees: fees,
    };
  return {
    "@type": "MerchantReturnPolicy",
    returnPolicyCategory: `${SCHEMA}MerchantReturnFiniteReturnWindow`,
    merchantReturnDays: window.value * DAYS[window.unit],
    returnFees: fees,
  };
}

/**
 * schema.org Product with its Offer (today's price in USD, availability, return policy), the
 * combined AggregateRating and up to five reviews.
 */
export function productJsonLd(
  product: RetailProduct,
  {
    url,
    category,
    price,
    priceValidUntil,
    rating,
    reviews,
  }: {
    url: string;
    category: string;
    /** Today's price (USD). */
    price: number;
    /** When today's price ends (a flash sale), ISO date. */
    priceValidUntil?: string | null;
    rating: { rating: number; count: number };
    reviews: readonly ReviewEntry[];
  }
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
      price: price.toFixed(2),
      ...(priceValidUntil ? { priceValidUntil: priceValidUntil.slice(0, 10) } : {}),
      availability: schemaAvailability(product),
      itemCondition: `${SCHEMA}NewCondition`,
      hasMerchantReturnPolicy: returnPolicy(product.returnWindow, product.freeReturns),
    },
    ...(rating.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.rating,
            reviewCount: rating.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(reviews.length
      ? {
          review: reviews.slice(0, 5).map((review) => ({
            "@type": "Review",
            author: { "@type": "Person", name: review.name },
            datePublished: review.date.slice(0, 10),
            ...(review.title ? { name: review.title } : {}),
            reviewBody: review.body,
            reviewRating: {
              "@type": "Rating",
              ratingValue: review.rating,
              bestRating: 5,
              worstRating: 1,
            },
          })),
        }
      : {}),
  };
}
