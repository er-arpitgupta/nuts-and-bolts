import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { normalizeRetailProduct } from "@/entities/product";
import {
  colorStock,
  initialSelection,
  missingOptions,
  needsColor,
  needsSize,
  selectedVariant,
  selectionFromVariant,
  sizeStock,
} from "./selection";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);
const byId = (id: number) => products.find((product) => product.id === id)!;
const shirt = byId(85);
const airpods = byId(100);
const mascara = byId(1);

describe("variant selection", () => {
  it("knows which options a product has and which are missing", () => {
    expect([needsColor(shirt), needsSize(shirt)]).toEqual([true, true]);
    expect([needsColor(airpods), needsSize(airpods)]).toEqual([true, false]);
    expect(missingOptions(mascara, { color: null, size: null })).toEqual([]);
    expect(missingOptions(shirt, { color: null, size: null })).toEqual(["color", "size"]);
    expect(missingOptions(shirt, { color: shirt.colors[0]!.id, size: "XXL" })).toEqual(["size"]);
  });

  it("resolves the variant of a complete choice only", () => {
    const color = shirt.colors[0]!.id;
    expect(selectedVariant(shirt, { color, size: null })).toBeNull();
    expect(selectedVariant(shirt, { color, size: "M" })?.id).toBe(`85:${color}:M`);
    expect(selectedVariant(airpods, { color: "black", size: null })?.id).toBe("100:black:-");
    expect(selectedVariant(mascara, { color: null, size: null })).toBeNull();
  });

  it("counts stock per colour and size", () => {
    const color = shirt.colors[0]!.id;
    const inColor = shirt.variants.filter((variant) => variant.color === color);
    expect(colorStock(shirt, color, null)).toBe(
      inColor.reduce((sum, variant) => sum + variant.stock, 0)
    );
    expect(colorStock(shirt, color, "M")).toBe(
      inColor.find((variant) => variant.size === "M")!.stock
    );
    expect(sizeStock(shirt, "M", null)).toBe(
      shirt.variants
        .filter((variant) => variant.size === "M")
        .reduce((sum, variant) => sum + variant.stock, 0)
    );
    expect(colorStock(airpods, "red", null)).toBe(0);
  });

  it("starts from the URL variant, else the first colour in stock", () => {
    expect(selectionFromVariant(shirt, "85:red:L")).toEqual({ color: "red", size: "L" });
    expect(selectionFromVariant(shirt, "999:red:L")).toBeNull();
    expect(selectionFromVariant(shirt, null)).toBeNull();
    expect(initialSelection(shirt, "85:red:L")).toEqual({ color: "red", size: "L" });
    expect(initialSelection(airpods, null)).toEqual({ color: "black", size: null });
    expect(initialSelection(mascara, "nonsense")).toEqual({ color: null, size: null });
    const soldOut = { ...airpods, variants: airpods.variants.map((v) => ({ ...v, stock: 0 })) };
    expect(initialSelection(soldOut, null).color).toBe(airpods.colors[0]!.id);
  });
});
