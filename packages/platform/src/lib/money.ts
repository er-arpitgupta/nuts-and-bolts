/**
 * Money helpers. Amounts are stored in US dollars and calculated in integer cents, so totals never
 * show floating-point artefacts such as 0.30000000000000004. Display currencies are converted with
 * fixed reference rates (a real deployment would load rates from the backend).
 */

export const toCents = (amount: number): number => Math.round((Number(amount) || 0) * 100);
export const fromCents = (cents: number): number => Math.round(cents) / 100;

/** Multiplies a dollar amount by a factor and rounds to the cent. */
export const multiplyMoney = (amount: number, factor: number): number =>
  fromCents(Math.round(toCents(amount) * factor));

export const sumMoney = (amounts: number[]): number =>
  fromCents(amounts.reduce((total, amount) => total + toCents(amount), 0));

export const CURRENCIES = [
  { code: "USD", rate: 1 },
  { code: "EUR", rate: 0.92 },
  { code: "GBP", rate: 0.79 },
  { code: "CAD", rate: 1.37 },
  { code: "AUD", rate: 1.52 },
  { code: "INR", rate: 83.4 },
  { code: "JPY", rate: 151.2 },
  { code: "CNY", rate: 7.24 },
  { code: "KRW", rate: 1365 },
  { code: "BRL", rate: 5.05 },
  { code: "MXN", rate: 17.1 },
  { code: "CHF", rate: 0.9 },
  { code: "AED", rate: 3.67 },
  { code: "SAR", rate: 3.75 },
  { code: "TRY", rate: 32.4 },
  { code: "PLN", rate: 3.98 },
  { code: "IDR", rate: 15850 },
  { code: "RUB", rate: 92.5 },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];
export const BASE_CURRENCY: CurrencyCode = "USD";

export const isCurrencyCode = (value: unknown): value is CurrencyCode =>
  CURRENCIES.some((currency) => currency.code === value);

export function convertFromUsd(amountUsd: number, currency: CurrencyCode): number {
  const rate = CURRENCIES.find((item) => item.code === currency)?.rate ?? 1;
  return (Number(amountUsd) || 0) * rate;
}

const formatterCache = new Map<string, Intl.NumberFormat>();

/** Formats a USD amount in the display currency, e.g. formatMoney(12.5, "EUR", "de-DE") → "11,50 €". */
export function formatMoney(
  amountUsd: number,
  currency: CurrencyCode = BASE_CURRENCY,
  locale = "en-US",
  options: { compact?: boolean } = {}
): string {
  const cacheKey = `${locale}|${currency}|${options.compact ? "c" : ""}`;
  let formatter = formatterCache.get(cacheKey);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      ...(options.compact
        ? { notation: "compact", maximumFractionDigits: 1 }
        : { currencyDisplay: "narrowSymbol" }),
    });
    formatterCache.set(cacheKey, formatter);
  }
  return formatter.format(convertFromUsd(amountUsd, currency));
}
