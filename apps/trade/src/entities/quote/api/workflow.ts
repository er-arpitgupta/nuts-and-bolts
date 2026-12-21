import type { MessageKey } from "@nb/platform/i18n";
import { simulateLatency } from "@nb/platform/lib/async";
import { addDays } from "@nb/platform/lib/date";
import { createDocumentNumber, createId } from "@nb/platform/lib/id";
import { cartActions } from "@/entities/cart/model/store";
import { notify } from "@/entities/notification";
import { unitPriceFor } from "@/entities/product/model/pricing";
import type { Product } from "@/entities/product/model/types";
import { useAccountsStore } from "@/entities/user/model/store";
import type { User } from "@/entities/user/model/types";
import {
  getQuote,
  QUOTE_VALIDITY_DAYS,
  quoteStatus,
  useQuoteStore,
  type Quote,
} from "../model/quote";

/** Request-for-quote workflow: buyers request, the store (super admin) prices, buyers accept. */

type QuoteResult = { ok: true; quote: Quote } | { ok: false; error: MessageKey };

const sellers = () =>
  useAccountsStore
    .getState()
    .users.filter((user) => user.isSuperAdmin && user.isActive)
    .map((user) => user.id);

const link = (quote: Quote) => `/account/quotes/${quote.id}`;

export const canRespondToQuote = (quote: Quote, user: User | null) =>
  Boolean(user?.isSuperAdmin) && quote.status === "requested";

export const canViewQuote = (quote: Quote, user: User | null) =>
  Boolean(user) &&
  (user!.isSuperAdmin ||
    quote.userId === user!.id ||
    (user!.role !== "buyer" && quote.companyId === user!.companyId));

export async function requestQuote(
  user: User,
  items: Array<{ product: Product; quantity: number; targetUnitPrice?: number | null }>,
  note: string
): Promise<QuoteResult> {
  if (!items.length) return { ok: false, error: "quotes.errors.empty" };
  await simulateLatency();
  const now = new Date();
  const quote: Quote = {
    id: createId("qte"),
    number: createDocumentNumber(
      "RFQ",
      useQuoteStore.getState().quotes.map((item) => item.number),
      now
    ),
    companyId: user.companyId,
    userId: user.id,
    buyerName: user.name,
    buyerEmail: user.email,
    status: "requested",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    lines: items.map(({ product, quantity, targetUnitPrice }) => ({
      productId: product.id,
      sku: product.sku,
      title: product.title,
      thumbnail: product.thumbnail,
      quantity,
      listUnitPrice: unitPriceFor(product, quantity),
      targetUnitPrice: targetUnitPrice && targetUnitPrice > 0 ? targetUnitPrice : null,
      quotedUnitPrice: null,
    })),
    messages: note.trim()
      ? [{ at: now.toISOString(), author: user.name, role: "buyer", text: note.trim() }]
      : [],
    validUntil: null,
    respondedAt: null,
    respondedBy: null,
  };
  useQuoteStore.getState().add(quote);
  notify(sellers(), "quote_requested", { quote: quote.number, buyer: user.name }, link(quote));
  return { ok: true, quote };
}

export async function respondToQuote(
  actor: User,
  quoteId: string,
  prices: Record<number, number>,
  note: string,
  validDays = QUOTE_VALIDITY_DAYS
): Promise<QuoteResult> {
  const quote = getQuote(quoteId);
  if (!quote || !canRespondToQuote(quote, actor))
    return { ok: false, error: "quotes.errors.notAllowed" };
  if (quote.lines.some((line) => !(prices[line.productId]! > 0)))
    return { ok: false, error: "quotes.errors.pricesRequired" };
  await simulateLatency();
  const now = new Date();
  useQuoteStore.getState().update(quoteId, (current) => ({
    ...current,
    status: "quoted",
    lines: current.lines.map((line) => ({
      ...line,
      quotedUnitPrice: Math.round(prices[line.productId]! * 100) / 100,
    })),
    messages: note.trim()
      ? [
          ...current.messages,
          { at: now.toISOString(), author: actor.name, role: "seller", text: note.trim() },
        ]
      : current.messages,
    validUntil: addDays(now, validDays).toISOString(),
    respondedAt: now.toISOString(),
    respondedBy: actor.name,
  }));
  notify([quote.userId], "quote_responded", { quote: quote.number }, link(quote));
  return { ok: true, quote: getQuote(quoteId)! };
}

/** Accepting puts the quoted lines in the buyer's cart at the agreed prices. */
export async function acceptQuote(user: User, quoteId: string): Promise<QuoteResult> {
  const quote = getQuote(quoteId);
  if (!quote || quote.userId !== user.id || quoteStatus(quote) !== "quoted")
    return { ok: false, error: "quotes.errors.notAllowed" };
  await simulateLatency();
  useQuoteStore.getState().update(quoteId, (current) => ({ ...current, status: "accepted" }));
  cartActions.addQuoted(
    user.id,
    quote.lines.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      quote: {
        quoteId: quote.id,
        quoteNumber: quote.number,
        unitPrice: line.quotedUnitPrice ?? line.listUnitPrice,
      },
    }))
  );
  notify(sellers(), "quote_accepted", { quote: quote.number, buyer: user.name }, link(quote));
  return { ok: true, quote: getQuote(quoteId)! };
}

export async function declineQuote(user: User, quoteId: string, reason = ""): Promise<QuoteResult> {
  const quote = getQuote(quoteId);
  if (!quote || quote.userId !== user.id || quoteStatus(quote) !== "quoted")
    return { ok: false, error: "quotes.errors.notAllowed" };
  await simulateLatency();
  useQuoteStore.getState().update(quoteId, (current) => ({
    ...current,
    status: "declined",
    messages: reason.trim()
      ? [
          ...current.messages,
          { at: new Date().toISOString(), author: user.name, role: "buyer", text: reason.trim() },
        ]
      : current.messages,
  }));
  notify(sellers(), "quote_declined", { quote: quote.number, buyer: user.name }, link(quote));
  return { ok: true, quote: getQuote(quoteId)! };
}

export async function cancelQuote(user: User, quoteId: string): Promise<QuoteResult> {
  const quote = getQuote(quoteId);
  if (!quote || quote.userId !== user.id || quote.status !== "requested")
    return { ok: false, error: "quotes.errors.notAllowed" };
  await simulateLatency();
  useQuoteStore.getState().update(quoteId, (current) => ({ ...current, status: "cancelled" }));
  return { ok: true, quote: getQuote(quoteId)! };
}

export function addQuoteMessage(actor: User, quoteId: string, text: string): QuoteResult {
  const quote = getQuote(quoteId);
  if (!quote || !canViewQuote(quote, actor))
    return { ok: false, error: "quotes.errors.notAllowed" };
  if (!text.trim()) return { ok: false, error: "validation.required" };
  useQuoteStore.getState().update(quoteId, (current) => ({
    ...current,
    messages: [
      ...current.messages,
      {
        at: new Date().toISOString(),
        author: actor.name,
        role: actor.isSuperAdmin ? "seller" : "buyer",
        text: text.trim(),
      },
    ],
  }));
  return { ok: true, quote: getQuote(quoteId)! };
}
