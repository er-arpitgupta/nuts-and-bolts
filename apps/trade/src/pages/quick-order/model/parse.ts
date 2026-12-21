import { fromCents, toCents } from "@nb/platform/lib/money";
import { parseCsv } from "@nb/platform/lib/csv";
import {
  findBySku,
  normalizeQuantity,
  quantityIssue,
  unitPriceFor,
  type Product,
} from "@/entities/product";

/**
 * Quick order parsing and validation (pure). Every input mode (typed lines, pasted text, CSV file)
 * becomes a list of raw entries `{ sku, quantity, line }`, which `validateEntries` resolves against
 * the catalogue: SKUs are case-insensitive, duplicates are merged, unknown SKUs and invalid
 * quantities are flagged, and quantities are raised to the MOQ / whole packs (and reported).
 */

export interface RawEntry {
  sku: string;
  /** Text as typed; empty means 1 (raised to the MOQ). */
  quantity: string;
  /** 1-based source line (row) number, shown to the user. */
  line: number;
}

type LineStatus = "ok" | "adjusted" | "error";
type LineError = "unknownSku" | "missingSku" | "invalidQuantity";
type LineAdjustment = "belowMoq" | "notPackMultiple" | "tooMany";

export interface ValidatedLine {
  /** Stable key: product id for resolved lines, otherwise SKU + source line. */
  key: string;
  sku: string;
  /** Source lines merged into this one (ascending). */
  lines: number[];
  product: Product | null;
  /** Sum of the requested quantities (null when invalid). */
  requested: number | null;
  /** Quantity that will be ordered (0 for errors). */
  quantity: number;
  status: LineStatus;
  error: LineError | null;
  adjustment: LineAdjustment | null;
  unitPrice: number;
  lineTotal: number;
}

export interface QuickOrderSummary {
  ready: number;
  adjusted: number;
  errors: number;
  units: number;
  total: number;
}

// Header cells contain words only (SKUs nearly always contain digits).
const HEADER_SKU = /^[a-z .#_-]*\b(sku|item|part|product|code|article|ref)\b[a-z .#_-]*$/i;
const HEADER_QTY =
  /^[a-z .#_-]*\b(qty|quantity|quantities|amount|units?|count|pcs|pieces)\b[a-z .#_-]*$/i;

/**
 * A positive whole number, allowing thousands separators ("1,000") and surrounding spaces.
 * Empty input means 1 (the MOQ is applied later). Returns null for anything else.
 */
export function parseQuantity(raw: string): number | null {
  const text = String(raw ?? "").trim();
  if (!text) return 1;
  const digits = /^\d{1,3}([,\s]\d{3})+$/.test(text) ? text.replace(/[,\s]/g, "") : text;
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return value >= 1 ? value : null;
}

const isQuantityText = (value: string) => value.trim() !== "" && parseQuantity(value) !== null;

/**
 * Language-independent header check: two or more cells and no digits anywhere (SKUs nearly always
 * contain digits). This recognises translated templates such as "Artikelnummer;Menge" or "品番,数量".
 */
const looksLikeHeader = (row: readonly string[]) =>
  row.length >= 2 && row.every((cell) => cell.trim() !== "" && !/\d/.test(cell));

/**
 * Table rows (CSV file or pasted cells) → raw entries. The header row is optional: when present,
 * its SKU and quantity columns are used in any order; otherwise column 1 is the SKU and column 2
 * the quantity. `lines` gives each row's source line number (defaults to its position).
 */
export function entriesFromRows(
  rows: readonly string[][],
  lines: readonly number[] = rows.map((_, index) => index + 1)
): RawEntry[] {
  const first = rows[0] ?? [];
  const skuHeader = first.findIndex((cell) => HEADER_SKU.test(cell.trim()));
  const qtyHeader = first.findIndex((cell) => HEADER_QTY.test(cell.trim()));
  const hasHeader =
    ((skuHeader !== -1 || qtyHeader !== -1) && !first.some(isQuantityText)) ||
    looksLikeHeader(first);
  const skuIndex = hasHeader && skuHeader !== -1 ? skuHeader : 0;
  const qtyIndex = hasHeader && qtyHeader !== -1 ? qtyHeader : skuIndex === 0 ? 1 : 0;

  return rows
    .map((row, index) => ({
      sku: (row[skuIndex] ?? "").trim(),
      quantity: (row[qtyIndex] ?? "").trim(),
      line: lines[index] ?? index + 1,
    }))
    .slice(hasHeader ? 1 : 0)
    .filter((entry) => entry.sku || entry.quantity);
}

/**
 * Pasted text: one product per line as "SKU, qty", "SKU<TAB>qty", "SKU;qty" or "SKU qty"
 * (e.g. two columns copied from a spreadsheet). Empty lines are ignored but keep line numbers.
 */
export function parsePastedText(text: string): RawEntry[] {
  const rows: string[][] = [];
  const lines: number[] = [];
  String(text ?? "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .forEach((raw, index) => {
      const line = raw.trim();
      if (!line) return;
      rows.push(/[\t,;]/.test(line) ? (parseCsv(line)[0] ?? []) : line.split(/\s+/));
      lines.push(index + 1);
    });
  return entriesFromRows(rows, lines);
}

/** CSV (or tab/semicolon separated) file content → raw entries. */
export const parseCsvText = (text: string): RawEntry[] => entriesFromRows(parseCsv(text));

const lineTotalOf = (unitPrice: number, quantity: number) =>
  fromCents(toCents(unitPrice) * quantity);

/** Resolves, merges and normalises raw entries. The output keeps the order of first appearance. */
export function validateEntries(
  entries: readonly RawEntry[],
  products: readonly Product[]
): ValidatedLine[] {
  const result: ValidatedLine[] = [];
  const byProduct = new Map<number, ValidatedLine>();
  const unknown = new Map<string, ValidatedLine>();

  for (const entry of entries) {
    const sku = entry.sku.trim().toUpperCase();
    const product = findBySku(products, sku);
    const requested = parseQuantity(entry.quantity);
    const base = {
      sku,
      product,
      lines: [entry.line],
      quantity: 0,
      adjustment: null,
      unitPrice: 0,
      lineTotal: 0,
    };

    if (!sku) {
      result.push({
        ...base,
        key: `missing:${entry.line}`,
        requested,
        status: "error",
        error: "missingSku",
      });
    } else if (!product) {
      const existing = unknown.get(sku);
      if (existing) existing.lines.push(entry.line);
      else {
        const line: ValidatedLine = {
          ...base,
          key: `unknown:${sku}`,
          requested,
          status: "error",
          error: "unknownSku",
        };
        unknown.set(sku, line);
        result.push(line);
      }
    } else if (requested === null) {
      result.push({
        ...base,
        key: `invalid:${product.id}:${entry.line}`,
        requested: null,
        status: "error",
        error: "invalidQuantity",
      });
    } else {
      const existing = byProduct.get(product.id);
      if (existing) {
        existing.lines.push(entry.line);
        existing.requested = (existing.requested ?? 0) + requested;
      } else {
        const line: ValidatedLine = {
          ...base,
          sku: product.sku,
          key: `product:${product.id}`,
          requested,
          status: "ok",
          error: null,
        };
        byProduct.set(product.id, line);
        result.push(line);
      }
    }
  }

  for (const line of byProduct.values()) {
    const product = line.product!;
    const requested = line.requested ?? 1;
    const quantity = normalizeQuantity(product, requested) ?? product.moq;
    const issue = quantityIssue(product, requested);
    line.quantity = quantity;
    line.status = quantity === requested ? "ok" : "adjusted";
    line.adjustment = quantity !== requested && issue && issue !== "invalid" ? issue : null;
    line.unitPrice = unitPriceFor(product, quantity);
    line.lineTotal = lineTotalOf(line.unitPrice, quantity);
  }
  for (const line of result) line.lines.sort((a, b) => a - b);
  return result;
}

export function summarize(lines: readonly ValidatedLine[]): QuickOrderSummary {
  const valid = lines.filter((line) => line.status !== "error");
  return {
    ready: valid.length,
    adjusted: lines.filter((line) => line.status === "adjusted").length,
    errors: lines.length - valid.length,
    units: valid.reduce((total, line) => total + line.quantity, 0),
    total: fromCents(valid.reduce((total, line) => total + toCents(line.lineTotal), 0)),
  };
}

/** Lines that can go to the cart, a requisition list or a quote request. */
export const orderableLines = (lines: readonly ValidatedLine[]) =>
  lines
    .filter((line) => line.status !== "error" && line.product)
    .map((line) => ({ productId: line.product!.id, quantity: line.quantity }));

/** A row of the "Enter SKUs" form: free text (or a picked product) and a quantity. */
export interface EntryRow {
  id: string;
  text: string;
  productId: number | null;
  quantity: string;
}

/** Typed rows → raw entries; blank rows are skipped but keep their position as line number. */
export function entriesFromEntryRows(
  rows: readonly EntryRow[],
  products: readonly Product[]
): RawEntry[] {
  return rows.flatMap((row, index) => {
    if (!row.text.trim() && !row.quantity.trim()) return [];
    const picked =
      row.productId === null ? null : products.find((product) => product.id === row.productId);
    return [{ sku: picked?.sku ?? row.text.trim(), quantity: row.quantity, line: index + 1 }];
  });
}
