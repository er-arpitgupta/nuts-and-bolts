import { describe, expect, it } from "vitest";
import { buildTiers, MAX_LINE_QTY } from "@/entities/product/model/pricing";
import type { Product } from "@/entities/product/model/types";
import {
  entriesFromEntryRows,
  entriesFromRows,
  orderableLines,
  parseCsvText,
  parsePastedText,
  parseQuantity,
  summarize,
  validateEntries,
} from "./parse";

function makeProduct(id: number, sku: string, price: number, moq = 1, packSize = 1): Product {
  return {
    id,
    title: `Product ${id}`,
    slug: `product-${id}`,
    sku,
    brand: null,
    description: "",
    category: "tools",
    price,
    stock: 100,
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
  };
}

const bolt = makeProduct(1, "BOLT-001", 2, 12, 6);
const drill = makeProduct(2, "DRL-200", 100);
const products = [bolt, drill];

describe("parseQuantity", () => {
  it("accepts positive whole numbers with thousands separators", () => {
    expect(parseQuantity("12")).toBe(12);
    expect(parseQuantity(" 1,000 ")).toBe(1000);
    expect(parseQuantity("")).toBe(1);
  });

  it("rejects zero, negatives, decimals and text", () => {
    for (const value of ["0", "-3", "2.5", "abc", "1,00"]) expect(parseQuantity(value)).toBeNull();
  });
});

describe("parsePastedText", () => {
  it("reads comma, tab, semicolon and space separated lines and keeps line numbers", () => {
    const text = "bolt-001, 12\nDRL-200\t3\n\nBOLT-001;6\nDRL-200 4\nDRL-200";
    expect(parsePastedText(text)).toEqual([
      { sku: "bolt-001", quantity: "12", line: 1 },
      { sku: "DRL-200", quantity: "3", line: 2 },
      { sku: "BOLT-001", quantity: "6", line: 4 },
      { sku: "DRL-200", quantity: "4", line: 5 },
      { sku: "DRL-200", quantity: "", line: 6 },
    ]);
  });

  it("skips a header row copied from a spreadsheet", () => {
    expect(parsePastedText("SKU\tQuantity\nDRL-200\t2")).toEqual([
      { sku: "DRL-200", quantity: "2", line: 2 },
    ]);
  });

  it("handles quoted cells with thousands separators", () => {
    expect(parsePastedText('DRL-200,"1,200"')).toEqual([
      { sku: "DRL-200", quantity: "1,200", line: 1 },
    ]);
  });
});

describe("entriesFromRows / parseCsvText", () => {
  it("works without a header row", () => {
    expect(parseCsvText("DRL-200,2\r\nBOLT-001,24\r\n")).toEqual([
      { sku: "DRL-200", quantity: "2", line: 1 },
      { sku: "BOLT-001", quantity: "24", line: 2 },
    ]);
  });

  it("uses the header to find the columns in any order", () => {
    const rows = [
      ["Qty", "Description", "Item number"],
      ["5", "Drill", "DRL-200"],
    ];
    expect(entriesFromRows(rows)).toEqual([{ sku: "DRL-200", quantity: "5", line: 2 }]);
  });

  it("does not treat a data row as a header", () => {
    expect(entriesFromRows([["PART-1", "3"]])).toEqual([{ sku: "PART-1", quantity: "3", line: 1 }]);
  });

  it("recognises translated template headers (SKU first, quantity second)", () => {
    expect(parseCsvText("Artikelnummer;Menge\nDRL-200;5")).toEqual([
      { sku: "DRL-200", quantity: "5", line: 2 },
    ]);
    expect(parseCsvText("品番,数量\nDRL-200,3")).toEqual([
      { sku: "DRL-200", quantity: "3", line: 2 },
    ]);
  });
});

describe("entriesFromEntryRows", () => {
  it("uses the picked product's SKU, skips blank rows and keeps row numbers", () => {
    const rows = [
      { id: "a", text: "drill", productId: 2, quantity: "3" },
      { id: "b", text: "", productId: null, quantity: "" },
      { id: "c", text: " bolt-001 ", productId: null, quantity: "" },
    ];
    expect(entriesFromEntryRows(rows, products)).toEqual([
      { sku: "DRL-200", quantity: "3", line: 1 },
      { sku: "bolt-001", quantity: "", line: 3 },
    ]);
  });
});

describe("validateEntries", () => {
  it("resolves SKUs case-insensitively and merges duplicates", () => {
    const lines = validateEntries(
      [
        { sku: "drl-200", quantity: "2", line: 1 },
        { sku: "DRL-200", quantity: "3", line: 4 },
      ],
      products
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      sku: "DRL-200",
      lines: [1, 4],
      requested: 5,
      quantity: 5,
      status: "ok",
      unitPrice: 100,
      lineTotal: 500,
    });
  });

  it("raises quantities to the MOQ and whole packs and reports the adjustment", () => {
    const [belowMoq] = validateEntries([{ sku: "BOLT-001", quantity: "5", line: 1 }], products);
    expect(belowMoq).toMatchObject({ quantity: 12, status: "adjusted", adjustment: "belowMoq" });
    const [packs] = validateEntries([{ sku: "BOLT-001", quantity: "13", line: 1 }], products);
    expect(packs).toMatchObject({
      quantity: 18,
      status: "adjusted",
      adjustment: "notPackMultiple",
    });
    const [tooMany] = validateEntries(
      [{ sku: "DRL-200", quantity: String(MAX_LINE_QTY + 1), line: 1 }],
      products
    );
    expect(tooMany).toMatchObject({
      quantity: MAX_LINE_QTY,
      status: "adjusted",
      adjustment: "tooMany",
    });
  });

  it("applies the volume tier for the final quantity", () => {
    const [line] = validateEntries([{ sku: "BOLT-001", quantity: "120", line: 1 }], products);
    expect(line).toMatchObject({ quantity: 120, unitPrice: 1.7, lineTotal: 204 });
  });

  it("flags unknown SKUs (merged), missing SKUs and invalid quantities", () => {
    const lines = validateEntries(
      [
        { sku: "NOPE", quantity: "1", line: 1 },
        { sku: "nope", quantity: "2", line: 2 },
        { sku: "", quantity: "3", line: 3 },
        { sku: "DRL-200", quantity: "two", line: 4 },
        { sku: "DRL-200", quantity: "1", line: 5 },
      ],
      products
    );
    expect(lines.map((line) => [line.status, line.error, line.lines])).toEqual([
      ["error", "unknownSku", [1, 2]],
      ["error", "missingSku", [3]],
      ["error", "invalidQuantity", [4]],
      ["ok", null, [5]],
    ]);
  });

  it("summarises ready lines, units and the estimated total, and lists orderable lines", () => {
    const lines = validateEntries(
      [
        { sku: "DRL-200", quantity: "2", line: 1 },
        { sku: "BOLT-001", quantity: "1", line: 2 },
        { sku: "MISSING", quantity: "1", line: 3 },
      ],
      products
    );
    expect(summarize(lines)).toEqual({ ready: 2, adjusted: 1, errors: 1, units: 14, total: 224 });
    expect(orderableLines(lines)).toEqual([
      { productId: 2, quantity: 2 },
      { productId: 1, quantity: 12 },
    ]);
  });
});
