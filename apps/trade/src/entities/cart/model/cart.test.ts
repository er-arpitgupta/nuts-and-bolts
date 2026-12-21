import { describe, expect, it } from "vitest";
import { buildTiers } from "@/entities/product/model/pricing";
import type { Product } from "@/entities/product/model/types";
import {
  addLine,
  computeTotals,
  hydrateCart,
  mergeLines,
  removeLine,
  setLineQuantity,
  shippingFee,
  type CartLine,
} from "./cart";

function makeProduct(id: number, price: number, extra: Partial<Product> = {}): Product {
  const moq = extra.moq ?? 1;
  const packSize = extra.packSize ?? 1;
  return {
    id,
    title: `Product ${id}`,
    slug: `product-${id}`,
    sku: `SKU-${id}`,
    brand: null,
    description: "",
    category: "tools",
    price,
    stock: 50,
    availability: "in_stock",
    moq,
    packSize,
    tiers: buildTiers(price, moq, packSize),
    thumbnail: "",
    images: [],
    tags: [],
    weightKg: null,
    dimensionsCm: null,
    warranty: { kind: "none" },
    returnWindow: { kind: "none" },
    leadTime: "3-5d",
    barcode: null,
    createdAt: "2025-01-01T00:00:00.000Z",
    ...extra,
  };
}

const widget = makeProduct(1, 10, { moq: 12, packSize: 6 });
const gadget = makeProduct(2, 0.1);
const byId = new Map([widget, gadget].map((product) => [product.id, product]));

describe("cart lines", () => {
  it("adds at least the MOQ and sums repeated adds in whole packs", () => {
    let lines = addLine([], widget, 1);
    expect(lines).toMatchObject([{ productId: 1, quantity: 12 }]);
    lines = addLine(lines, widget, 1);
    expect(lines[0]!.quantity).toBe(18);
  });

  it("never deletes a line when the quantity input is invalid (BUG-08)", () => {
    const lines = addLine([], widget, 12);
    expect(setLineQuantity(lines, widget, "")).toEqual(lines);
    expect(setLineQuantity(lines, widget, 0)[0]!.quantity).toBe(12);
    expect(setLineQuantity(lines, widget, 25)[0]!.quantity).toBe(30);
  });

  it("does not change the quantity of a line locked to a quote", () => {
    const quoted: CartLine[] = [
      {
        productId: 1,
        quantity: 60,
        addedAt: "",
        quote: { quoteId: "q", quoteNumber: "RFQ-1", unitPrice: 7 },
      },
    ];
    expect(setLineQuantity(quoted, widget, 12)[0]!.quantity).toBe(60);
    expect(addLine(quoted, widget, 6)[0]!.quantity).toBe(60);
  });

  it("merges lines and skips unknown products", () => {
    const merged = mergeLines(
      [],
      [
        { productId: 1, quantity: 12 },
        { productId: 99, quantity: 1 },
        { productId: 2, quantity: 3 },
      ],
      byId
    );
    expect(merged.map((line) => line.productId)).toEqual([1, 2]);
    expect(removeLine(merged, 1).map((line) => line.productId)).toEqual([2]);
  });
});

describe("hydrateCart and totals", () => {
  it("prices lines at the tier price and reports savings", () => {
    const [item] = hydrateCart([{ productId: 1, quantity: 60, addedAt: "" }], byId);
    expect(item).toMatchObject({ unitPrice: 9, lineTotal: 540, savings: 60 });
  });

  it("uses the quoted price for quote lines", () => {
    const [item] = hydrateCart(
      [
        {
          productId: 1,
          quantity: 60,
          addedAt: "",
          quote: { quoteId: "q", quoteNumber: "RFQ-1", unitPrice: 7.5 },
        },
      ],
      byId
    );
    expect(item!.lineTotal).toBe(450);
  });

  it("adds money in integer cents (0.1 × 3 = 0.30, not 0.30000000000000004)", () => {
    const items = hydrateCart([{ productId: 2, quantity: 3, addedAt: "" }], byId);
    expect(computeTotals(items).subtotal).toBe(0.3);
  });

  it("adds shipping and tax to the tier-priced subtotal (no promo codes in trade)", () => {
    const items = hydrateCart([{ productId: 1, quantity: 120, addedAt: "" }], byId);
    const totals = computeTotals(items, { shippingMethod: "standard" });
    expect(totals).toEqual({
      subtotal: 1020,
      tierSavings: 180,
      shipping: 0,
      tax: 81.6,
      total: 1101.6,
      units: 120,
    });
  });

  it("charges shipping below the free threshold and skips tax for exempt companies", () => {
    const items = hydrateCart([{ productId: 1, quantity: 12, addedAt: "" }], byId);
    const totals = computeTotals(items, { taxExempt: true });
    expect(totals.tax).toBe(0);
    expect(totals.shipping).toBe(25);
    expect(totals.total).toBe(145);
  });

  it("charges shipping by method", () => {
    expect(shippingFee("standard", 499)).toBe(25);
    expect(shippingFee("standard", 500)).toBe(0);
    expect(shippingFee("express", 5000)).toBe(60);
    expect(shippingFee("pickup", 10)).toBe(0);
    expect(computeTotals([]).total).toBe(0);
  });
});
