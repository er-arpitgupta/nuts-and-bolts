import type { MessageKey } from "@nb/platform/i18n";
import { fromCents, toCents } from "@nb/platform/lib/money";

/** Card artwork the buyer picks (labels: `giftcards.design.<design>`). */
export const GIFT_CARD_DESIGNS = ["celebrate", "birthday", "thanks", "holiday", "classic"] as const;
export type GiftCardDesign = (typeof GIFT_CARD_DESIGNS)[number];

export const GIFT_CARD_PRESETS = [25, 50, 100, 150] as const;
export const GIFT_CARD_MIN = 10;
export const GIFT_CARD_MAX = 500;
const GIFT_CARD_VALIDITY_YEARS = 5;
export const GIFT_CARD_MESSAGE_MAX = 300;

export interface GiftCardEntry {
  kind: "issue" | "redeem" | "refund";
  /** Positive amount (USD). */
  amount: number;
  /** Order paid with the card (redeem, refund). */
  orderNumber: string | null;
  at: string;
}

/** An e-gift card or store credit. Balances are USD; the code is the bearer credential. */
export interface GiftCard {
  id: string;
  /** XXXX-XXXX-XXXX-XXXX */
  code: string;
  initialBalance: number;
  balance: number;
  currency: "USD";
  recipientName: string;
  recipientEmail: string;
  message: string;
  design: GiftCardDesign;
  senderName: string;
  /** Customer who bought it (null for guests and store credit). */
  purchaserId: string | null;
  /** Customer it was issued to as store credit, or the recipient when they have an account. */
  ownerId: string | null;
  source: "purchase" | "store_credit" | "promotion";
  /** Return the store credit was issued for. */
  returnNumber: string | null;
  /** When the e-mail goes out (yyyy-mm-dd). */
  deliverOn: string;
  createdAt: string;
  expiresAt: string;
  ledger: GiftCardEntry[];
}

/** Why a code can't pay (messages: `giftcards.problem.<problem>`). */
export type GiftCardProblem = "format" | "unknown" | "expired" | "empty" | "duplicate";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_PATTERN = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

/** " gift 2026 demo-0050" → "GIFT-2026-DEMO-0050" (groups of four, upper case). */
export function normalizeGiftCardCode(raw: string): string {
  const compact = String(raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 16);
  return compact.match(/.{1,4}/g)?.join("-") ?? "";
}

export const isGiftCardCode = (code: string) => CODE_PATTERN.test(code);

/** A new random code that isn't in `taken`. */
export function generateGiftCardCode(
  taken: Iterable<string> = [],
  random: () => number = Math.random
): string {
  const used = new Set(taken);
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const chars = Array.from(
      { length: 16 },
      () => ALPHABET[Math.floor(random() * ALPHABET.length)]
    );
    const code = normalizeGiftCardCode(chars.join(""));
    if (!used.has(code)) return code;
  }
  throw new Error("Could not generate a unique gift card code");
}

/** "•••• 0050": the last group only, for receipts and order details. */
export const maskGiftCardCode = (code: string) => `•••• ${code.slice(-4)}`;

export function giftCardProblem(card: GiftCard | null, now: number): GiftCardProblem | null {
  if (!card) return "unknown";
  if (Date.parse(card.expiresAt) <= now) return "expired";
  if (card.balance <= 0) return "empty";
  return null;
}

/** Validation key for a gift card amount, or null when it is within the limits. */
export function giftCardAmountError(amount: number): MessageKey | null {
  if (!Number.isFinite(amount) || amount <= 0) return "validation.positive";
  if (amount < GIFT_CARD_MIN || amount > GIFT_CARD_MAX || toCents(amount) % 100 !== 0)
    return "giftcards.buy.amountRange";
  return null;
}

/** Expiry five years after issue. */
export function expiryFrom(createdAt: Date): Date {
  const expires = new Date(createdAt);
  expires.setFullYear(expires.getFullYear() + GIFT_CARD_VALIDITY_YEARS);
  return expires;
}

/** Applies a ledger entry to a card (a redemption never takes more than the balance). */
export function applyEntry(card: GiftCard, entry: GiftCardEntry): GiftCard {
  const balance = toCents(card.balance);
  const amount = Math.min(toCents(entry.amount), entry.kind === "redeem" ? balance : Infinity);
  const next =
    entry.kind === "redeem"
      ? balance - amount
      : entry.kind === "refund"
        ? Math.min(balance + amount, toCents(card.initialBalance))
        : balance;
  return {
    ...card,
    balance: fromCents(next),
    ledger: [...card.ledger, { ...entry, amount: fromCents(amount) }],
  };
}

/** Money paid with a card for an order and not refunded yet. */
export function paidForOrder(card: GiftCard, orderNumber: string): number {
  const cents = card.ledger
    .filter((entry) => entry.orderNumber === orderNumber)
    .reduce((sum, entry) => {
      if (entry.kind === "redeem") return sum + toCents(entry.amount);
      if (entry.kind === "refund") return sum - toCents(entry.amount);
      return sum;
    }, 0);
  return fromCents(Math.max(cents, 0));
}
