import {
  detectBrand,
  digitsOnly,
  parseExpiry,
  type CardInput,
  type SavedCardInput,
} from "@/entities/payment-method";

export const EMPTY_CARD: CardInput = { number: "", expiry: "", cvc: "", name: "" };

/** Ids of the card inputs, for focusing the first invalid one. */
export const cardFieldId = (prefix: string, field: keyof CardInput) => `${prefix}-card-${field}`;

export const CARD_FIELDS: Array<keyof CardInput> = ["number", "expiry", "cvc", "name"];

/** What to keep of a card the customer saves (never the number or the security code). */
export function cardToSave(card: CardInput): Omit<SavedCardInput, "customerId"> | null {
  const digits = digitsOnly(card.number);
  const expiry = parseExpiry(card.expiry);
  if (digits.length < 12 || !expiry) return null;
  return {
    brand: detectBrand(digits),
    last4: digits.slice(-4),
    expMonth: expiry.month,
    expYear: expiry.year,
    holder: card.name.trim(),
  };
}
