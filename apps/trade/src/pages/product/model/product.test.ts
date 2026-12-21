import { describe, expect, it } from "vitest";
import { normalizeProduct, type RawProduct } from "@/entities/product";
import { BRANCHES } from "@nb/commerce/location";
import { branchAvailability, lineTotal, productIndexing, productJsonLd } from "./product";

const product = (raw: Partial<RawProduct> = {}) =>
  normalizeProduct({
    id: 7,
    title: "Steel Bolt",
    price: 10,
    stock: 40,
    category: "kitchen-accessories",
    brand: "Acme",
    sku: "bolt-7",
    images: ["a.webp", "b.webp"],
    meta: { barcode: "1234567890123" },
    ...raw,
  });

describe("productJsonLd", () => {
  it("describes the product and its offer, without consumer ratings or reviews", () => {
    const data = productJsonLd(product({ rating: 4.5, reviews: [] }), {
      url: "https://trade.example/product/7/steel-bolt",
      category: "Kitchen",
    });
    expect(data).toMatchObject({
      "@type": "Product",
      name: "Steel Bolt",
      sku: "BOLT-7",
      gtin: "1234567890123",
      image: ["a.webp", "b.webp"],
      brand: { "@type": "Brand", name: "Acme" },
      offers: {
        priceCurrency: "USD",
        price: "10.00",
        availability: "https://schema.org/InStock",
        eligibleQuantity: { minValue: 4 },
      },
    });
    expect(data).not.toHaveProperty("aggregateRating");
    expect(data).not.toHaveProperty("review");
  });

  it("omits optional parts and maps backorders", () => {
    const data = productJsonLd(product({ brand: "", stock: 0, meta: {} }), {
      url: "/p",
      category: "Kitchen",
    });
    expect(data).not.toHaveProperty("brand");
    expect(data).not.toHaveProperty("gtin");
    expect(data.offers.availability).toBe("https://schema.org/BackOrder");
  });
});

describe("productIndexing", () => {
  const shop = "https://shop.example";

  it("indexes trade-only products on their own page", () => {
    expect(productIndexing(product({ category: "groceries" }), shop)).toEqual({ noIndex: false });
  });

  it("points products the Shop also sells at the Shop page and keeps them out of the index", () => {
    expect(
      productIndexing(product({ id: 100, title: "Apple Airpods", category: "laptops" }), shop)
    ).toEqual({ noIndex: true, canonicalUrl: "https://shop.example/product/100/apple-airpods" });
    expect(productIndexing(product({ category: "smartphones" }), "")).toEqual({
      noIndex: true,
      canonicalUrl: undefined,
    });
  });

  it("does not index a missing product", () => {
    expect(productIndexing(null, shop)).toEqual({ noIndex: true });
  });
});

describe("lineTotal", () => {
  it("uses the tier price for the quantity", () => {
    const item = product();
    expect(lineTotal(item, 4)).toBe(40);
    expect(lineTotal(item, 100)).toBe(850);
  });
});

describe("branchAvailability", () => {
  // Wednesday 10:00 local time: weekday branches are open.
  const wednesdayMorning = new Date(2026, 11, 16, 10, 0).getTime();
  const sundayMorning = new Date(2026, 11, 20, 10, 0).getTime();

  it("lists every branch with stock, opening state and today's hours, preferred first", () => {
    const rows = branchAvailability(product(), BRANCHES, wednesdayMorning, "220900");
    expect(rows).toHaveLength(BRANCHES.length);
    expect(rows[0]!.branch.id).toBe("220900");
    expect(rows.every((row) => row.open && row.hoursToday === "07:00-17:00")).toBe(true);
    const rest = rows.slice(1).map((row) => row.stock);
    expect(rest).toEqual([...rest].sort((a, b) => b - a));
  });

  it("marks branches closed on Sunday and has no stock for sold-out products", () => {
    const rows = branchAvailability(product({ stock: 0 }), BRANCHES, sundayMorning);
    expect(rows.every((row) => !row.open && row.hoursToday === null && row.stock === 0)).toBe(true);
  });
});
