import { fromCents, toCents } from "@nb/platform/lib/money";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";

export type QuoteStatus =
  "requested" | "quoted" | "accepted" | "declined" | "expired" | "cancelled";
export const QUOTE_STATUSES: QuoteStatus[] = [
  "requested",
  "quoted",
  "accepted",
  "declined",
  "expired",
  "cancelled",
];

export interface QuoteLine {
  productId: number;
  sku: string;
  title: string;
  thumbnail: string;
  quantity: number;
  /** Catalogue (tier) unit price when the quote was requested. */
  listUnitPrice: number;
  targetUnitPrice: number | null;
  quotedUnitPrice: number | null;
}

interface QuoteMessage {
  at: string;
  author: string;
  role: "buyer" | "seller";
  text: string;
}

export interface Quote {
  id: string;
  number: string;
  companyId: string;
  userId: string;
  buyerName: string;
  buyerEmail: string;
  /** Stored status; "expired" is derived from `validUntil` (see quoteStatus). */
  status: Exclude<QuoteStatus, "expired">;
  createdAt: string;
  updatedAt: string;
  lines: QuoteLine[];
  messages: QuoteMessage[];
  validUntil: string | null;
  respondedAt: string | null;
  respondedBy: string | null;
}

export const QUOTE_VALIDITY_DAYS = 30;

export function quoteStatus(quote: Quote, now: Date = new Date()): QuoteStatus {
  if (quote.status === "quoted" && quote.validUntil && new Date(quote.validUntil) < now)
    return "expired";
  return quote.status;
}

export const quoteTotals = (quote: Pick<Quote, "lines">) => {
  const list = quote.lines.reduce(
    (total, line) => total + toCents(line.listUnitPrice) * line.quantity,
    0
  );
  const quoted = quote.lines.reduce(
    (total, line) => total + toCents(line.quotedUnitPrice ?? line.listUnitPrice) * line.quantity,
    0
  );
  return {
    list: fromCents(list),
    quoted: fromCents(quoted),
    savings: fromCents(Math.max(list - quoted, 0)),
  };
};

interface QuoteState {
  quotes: Quote[];
  add(quote: Quote): void;
  update(quoteId: string, updater: (quote: Quote) => Quote): void;
}

export const useQuoteStore = createPersistedStore<QuoteState>(
  { name: "quotes", partialize: ({ quotes }) => ({ quotes }) },
  (set) => ({
    quotes: [],
    add: (quote) => set((state) => ({ quotes: [quote, ...state.quotes] })),
    update: (quoteId, updater) =>
      set((state) => ({
        quotes: state.quotes.map((quote) =>
          quote.id === quoteId ? { ...updater(quote), updatedAt: new Date().toISOString() } : quote
        ),
      })),
  })
);

export const useQuotes = () => useQuoteStore((state) => state.quotes);
export const getQuote = (quoteId: string) =>
  useQuoteStore.getState().quotes.find((quote) => quote.id === quoteId) ?? null;
