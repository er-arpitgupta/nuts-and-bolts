import type { MessageKey } from "@nb/platform/i18n";

/**
 * Payment card checks (pure): brand detection from the number prefix, Luhn checksum, expiry and
 * security code. Only brand, last four digits, expiry and holder name are ever stored.
 */

export type CardBrand =
  "visa" | "mastercard" | "amex" | "discover" | "jcb" | "diners" | "unionpay" | "unknown";

/** Brand names are trademarks and stay untranslated. */
export const CARD_BRAND_NAMES: Record<CardBrand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  jcb: "JCB",
  diners: "Diners Club",
  unionpay: "UnionPay",
  unknown: "Card",
};

const BRAND_RULES: Array<{ brand: CardBrand; pattern: RegExp; lengths: number[] }> = [
  { brand: "amex", pattern: /^3[47]/, lengths: [15] },
  { brand: "diners", pattern: /^3(0[0-5]|[689])/, lengths: [14, 16, 19] },
  { brand: "jcb", pattern: /^35(2[89]|[3-8])/, lengths: [16, 17, 18, 19] },
  { brand: "visa", pattern: /^4/, lengths: [13, 16, 19] },
  {
    brand: "mastercard",
    pattern: /^(5[1-5]|2(2[2-9][1-9]|2[3-9]|[3-6]|7[01]|720))/,
    lengths: [16],
  },
  { brand: "discover", pattern: /^(6011|65|64[4-9]|622)/, lengths: [16, 17, 18, 19] },
  { brand: "unionpay", pattern: /^62/, lengths: [16, 17, 18, 19] },
];

export const digitsOnly = (value: string) => String(value ?? "").replace(/\D/g, "");

export function detectBrand(number: string): CardBrand {
  const digits = digitsOnly(number);
  return BRAND_RULES.find((rule) => rule.pattern.test(digits))?.brand ?? "unknown";
}

const lengthsOf = (brand: CardBrand) =>
  BRAND_RULES.find((rule) => rule.brand === brand)?.lengths ?? [12, 13, 14, 15, 16, 17, 18, 19];

export const maxCardLength = (brand: CardBrand) => Math.max(...lengthsOf(brand));

export const cvcLength = (brand: CardBrand) => (brand === "amex" ? 4 : 3);

/** Luhn (mod 10) checksum. */
export function passesLuhn(number: string): boolean {
  const digits = digitsOnly(number);
  if (digits.length < 12) return false;
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/** "4242424242424242" → "4242 4242 4242 4242" (American Express: 4-6-5). */
export function formatCardNumber(value: string): string {
  const brand = detectBrand(value);
  const digits = digitsOnly(value).slice(0, maxCardLength(brand));
  if (brand === "amex")
    return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10)].filter(Boolean).join(" ");
  return digits.match(/.{1,4}/g)?.join(" ") ?? "";
}

/** "0429" or "04/29" or "4 / 2029" → { month: 4, year: 2029 }. */
export function parseExpiry(value: string): { month: number; year: number } | null {
  const match = /^\s*(\d{1,2})\s*\/?\s*(\d{2}|\d{4})\s*$/.exec(String(value ?? ""));
  if (!match) return null;
  const month = Number(match[1]);
  const raw = Number(match[2]);
  const year = raw < 100 ? 2000 + raw : raw;
  if (month < 1 || month > 12) return null;
  return { month, year };
}

/** Typing helper: "042" → "04/2", "1" stays "1". */
export function formatExpiryInput(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** A card is valid through the last day of its expiry month. */
export const isExpired = (month: number, year: number, now: Date = new Date()) =>
  year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);

export interface CardInput {
  number: string;
  expiry: string;
  cvc: string;
  name: string;
}

type CardErrors = Partial<Record<keyof CardInput, MessageKey>>;

export function validateCard(input: CardInput, now: Date = new Date()): CardErrors {
  const errors: CardErrors = {};
  const digits = digitsOnly(input.number);
  const brand = detectBrand(digits);
  if (!digits) errors.number = "validation.required";
  else if (!lengthsOf(brand).includes(digits.length) || !passesLuhn(digits))
    errors.number = "payments.card.invalidNumber";
  const expiry = parseExpiry(input.expiry);
  if (!input.expiry.trim()) errors.expiry = "validation.required";
  else if (!expiry) errors.expiry = "payments.card.invalidExpiry";
  else if (isExpired(expiry.month, expiry.year, now)) errors.expiry = "payments.card.expired";
  else if (expiry.year > now.getFullYear() + 20) errors.expiry = "payments.card.invalidExpiry";
  const cvc = digitsOnly(input.cvc);
  if (!cvc) errors.cvc = "validation.required";
  else if (cvc.length !== cvcLength(brand) || cvc !== input.cvc.trim())
    errors.cvc = "payments.card.invalidCvc";
  if (!input.name.trim()) errors.name = "validation.required";
  return errors;
}

/** "Visa •••• 4242" (stored on orders as the payment detail). */
export const cardLabel = (brand: CardBrand, last4: string) =>
  `${CARD_BRAND_NAMES[brand]} •••• ${last4}`;

/** "04/29" */
export const expiryLabel = (month: number, year: number) =>
  `${String(month).padStart(2, "0")}/${String(year % 100).padStart(2, "0")}`;
