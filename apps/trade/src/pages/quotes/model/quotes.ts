import { fromCents, toCents } from "@nb/platform/lib/money";
import { normalizeQuantity, type Product } from "@/entities/product";
import {
  QUOTE_STATUSES,
  canViewQuote,
  quoteStatus,
  quoteTotals,
  type Quote,
  type QuoteStatus,
} from "@/entities/quote";
import type { User } from "@/entities/user";

/** Quote list, request form and response helpers (pure). */

const DAY_MS = 24 * 60 * 60 * 1000;

export interface QuoteRow {
  quote: Quote;
  /** Effective status ("expired" is derived from the validity date). */
  status: QuoteStatus;
  validity: Validity;
}

export type Validity = ReturnType<typeof validity>;

/** Effective status and validity of one quote at `now`. */
export const quoteState = (quote: Quote, now: Date = new Date()) => ({
  status: quoteStatus(quote, now),
  validity: validity(quote, now),
});

/** Quotes the user may see (own; company's for approvers/admins; all for the store), newest first. */
export function visibleQuotes(
  quotes: readonly Quote[],
  user: User | null,
  now: Date = new Date()
): QuoteRow[] {
  return quotes
    .filter((quote) => canViewQuote(quote, user))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((quote) => ({ quote, status: quoteStatus(quote, now), validity: validity(quote, now) }));
}

export function statusCounts(rows: readonly QuoteRow[]): Partial<Record<QuoteStatus, number>> {
  const counts: Partial<Record<QuoteStatus, number>> = {};
  for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
  return counts;
}

export const STATUS_FILTERS = [
  "all",
  "requested",
  "quoted",
  "accepted",
  "declined",
  "expired",
  "cancelled",
] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export const QUOTE_SORTERS: Record<string, (a: QuoteRow, b: QuoteRow) => number> = {
  number: (a, b) => a.quote.number.localeCompare(b.quote.number),
  date: (a, b) => a.quote.createdAt.localeCompare(b.quote.createdAt),
  lines: (a, b) => a.quote.lines.length - b.quote.lines.length,
  total: (a, b) => quoteTotals(a.quote).quoted - quoteTotals(b.quote).quoted,
  status: (a, b) => QUOTE_STATUSES.indexOf(a.status) - QUOTE_STATUSES.indexOf(b.status),
  validUntil: (a, b) => (a.quote.validUntil ?? "9999").localeCompare(b.quote.validUntil ?? "9999"),
};

export const quoteSearchText = ({ quote }: QuoteRow) =>
  [
    quote.number,
    quote.buyerName,
    quote.buyerEmail,
    ...quote.lines.flatMap((line) => [line.sku, line.title]),
  ].join(" ");

/** Whole days left until the quote expires (0 in its last 24 hours; null without a date). */
export function validity(quote: Pick<Quote, "validUntil" | "respondedAt">, now: Date = new Date()) {
  if (!quote.validUntil) return null;
  const end = new Date(quote.validUntil).getTime();
  const start = quote.respondedAt ? new Date(quote.respondedAt).getTime() : end - 30 * DAY_MS;
  const msLeft = end - now.getTime();
  return {
    expired: msLeft < 0,
    daysLeft: Math.max(Math.floor(msLeft / DAY_MS), 0),
    /** Share of the validity period that is left (0–1), for a progress bar. */
    remaining: end > start ? Math.min(Math.max(msLeft / (end - start), 0), 1) : 0,
  };
}

/** A price typed by the user: positive, at most 2 decimals ("7,25" works too). null when invalid. */
export function parsePrice(raw: string): number | null {
  const text = String(raw ?? "")
    .trim()
    .replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const value = Number(text);
  return value > 0 ? value : null;
}

/** "100:50,105:10" ↔ [{ productId: 100, quantity: 50 }, …] (quick order → quote request). */
export function decodeItems(raw: string | null): Array<{ productId: number; quantity: number }> {
  if (!raw) return [];
  return raw
    .split(",")
    .map((pair) => pair.split(":").map(Number))
    .filter(
      ([id, quantity]) =>
        Number.isInteger(id) && id! > 0 && Number.isFinite(quantity) && quantity! > 0
    )
    .map(([productId, quantity]) => ({ productId: productId!, quantity: quantity! }));
}

export interface DraftLine {
  product: Product;
  quantity: number;
  /** Target unit price as typed ("" = none). */
  target: string;
}

/** Builds request lines from product ids and quantities, merging duplicates (MOQ/pack aware). */
export function draftLines(
  items: ReadonlyArray<{ productId: number; quantity: number }>,
  byId: ReadonlyMap<number, Product>
): DraftLine[] {
  const lines: DraftLine[] = [];
  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product) continue;
    const existing = lines.find((line) => line.product.id === product.id);
    const quantity =
      normalizeQuantity(product, (existing?.quantity ?? 0) + item.quantity) ?? product.moq;
    if (existing) existing.quantity = quantity;
    else lines.push({ product, quantity, target: "" });
  }
  return lines;
}

export type DraftErrors = Record<number, "validation.positive">;

/** Target prices must be valid positive amounts when given. */
export function validateDraft(lines: readonly DraftLine[]): {
  errors: DraftErrors;
  empty: boolean;
} {
  const errors: DraftErrors = {};
  for (const line of lines)
    if (line.target.trim() && parsePrice(line.target) === null)
      errors[line.product.id] = "validation.positive";
  return { errors, empty: lines.length === 0 };
}

/** Seller response: one price per line (as typed). Returns the parsed prices or the invalid lines. */
export function parseResponsePrices(quote: Pick<Quote, "lines">, typed: Record<number, string>) {
  const prices: Record<number, number> = {};
  const invalid: number[] = [];
  for (const line of quote.lines) {
    const price = parsePrice(typed[line.productId] ?? "");
    if (price === null) invalid.push(line.productId);
    else prices[line.productId] = price;
  }
  return { prices, invalid };
}

/** Total of a priced response (lines without a valid price count at list price). */
export function responseTotal(quote: Pick<Quote, "lines">, prices: Record<number, number>) {
  return fromCents(
    quote.lines.reduce(
      (total, line) =>
        total + toCents(prices[line.productId] ?? line.listUnitPrice) * line.quantity,
      0
    )
  );
}
