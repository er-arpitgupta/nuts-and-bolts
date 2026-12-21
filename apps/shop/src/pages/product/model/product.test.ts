import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { normalizeRetailProduct } from "@/entities/product";
import { reviewEntries } from "@/entities/review";
import { productJsonLd, returnPolicy, schemaAvailability } from "./product";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);
const airpods = products.find((product) => product.id === 100)!;

describe("product structured data", () => {
  it("describes the offer, rating and reviews", () => {
    const json = productJsonLd(airpods, {
      url: "https://shop.example/product/100/apple-airpods",
      category: "Mobile accessories",
      price: 99.5,
      priceValidUntil: "2026-12-18T10:00:00.000Z",
      rating: { rating: 4.3, count: 30 },
      reviews: reviewEntries(airpods, []),
    });
    expect(json).toMatchObject({
      "@type": "Product",
      name: "Apple Airpods",
      sku: airpods.sku,
      brand: { "@type": "Brand", name: "Apple" },
      offers: {
        price: "99.50",
        priceCurrency: "USD",
        priceValidUntil: "2026-12-18",
        availability: "https://schema.org/InStock",
      },
      aggregateRating: { ratingValue: 4.3, reviewCount: 30 },
    });
    expect(json.review).toHaveLength(Math.min(airpods.reviews.length, 5));
    const none = productJsonLd(
      { ...airpods, brand: null, barcode: null, images: [] },
      { url: "u", category: "c", price: 1, rating: { rating: 0, count: 0 }, reviews: [] }
    );
    expect(none).not.toHaveProperty("aggregateRating");
    expect(none).not.toHaveProperty("review");
    expect(none).not.toHaveProperty("brand");
    expect(none.image).toEqual([airpods.thumbnail]);
  });

  it("maps availability and return windows", () => {
    expect(schemaAvailability({ preorderDate: "2027-01-01", availability: "out_of_stock" })).toBe(
      "https://schema.org/PreOrder"
    );
    expect(schemaAvailability({ preorderDate: null, availability: "out_of_stock" })).toBe(
      "https://schema.org/OutOfStock"
    );
    expect(schemaAvailability({ preorderDate: null, availability: "low_stock" })).toBe(
      "https://schema.org/LimitedAvailability"
    );
    expect(returnPolicy({ kind: "none" }, false).returnPolicyCategory).toContain("NotPermitted");
    expect(returnPolicy({ kind: "lifetime" }, true)).toMatchObject({
      returnPolicyCategory: "https://schema.org/MerchantReturnUnlimitedWindow",
      returnFees: "https://schema.org/FreeReturn",
    });
    expect(returnPolicy({ kind: "period", value: 2, unit: "week" }, false)).toMatchObject({
      merchantReturnDays: 14,
      returnFees: "https://schema.org/ReturnShippingFees",
    });
  });
});
