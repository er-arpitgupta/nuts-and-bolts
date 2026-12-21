import { addDays } from "@nb/platform/lib/date";

/** Buy now, pay later: interest-free instalments with Klarna or Afterpay (pure, unit-tested). */

export const BNPL_PROVIDERS = [
  { id: "klarna", name: "Klarna", min: 35, max: 1500 },
  { id: "afterpay", name: "Afterpay", min: 35, max: 2000 },
] as const;

type BnplProvider = (typeof BNPL_PROVIDERS)[number];

/** Number of payments and days between them. */
export const INSTALMENTS = 4;
const INSTALMENT_INTERVAL_DAYS = 14;

/** Providers that accept an order of `total` (USD). */
export const bnplProviders = (total: number): BnplProvider[] =>
  BNPL_PROVIDERS.filter((provider) => total >= provider.min && total <= provider.max);

/**
 * Splits `total` into `count` payments in whole cents; the first payment takes the cents that do
 * not divide evenly, so the payments always add up to the total.
 */
export function splitInstalments(total: number, count = INSTALMENTS): number[] {
  const cents = Math.max(Math.round(total * 100), 0);
  const base = Math.floor(cents / count);
  return Array.from({ length: count }, (_, index) =>
    index === 0 ? (cents - base * (count - 1)) / 100 : base / 100
  );
}

/** Payment dates and amounts: today, then every INSTALMENT_INTERVAL_DAYS days. */
export const instalmentSchedule = (total: number, now: Date, count = INSTALMENTS) =>
  splitInstalments(total, count).map((amount, index) => ({
    amount,
    date: addDays(now, index * INSTALMENT_INTERVAL_DAYS),
  }));
