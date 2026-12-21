import { STORAGE_PREFIX } from "@nb/platform/lib/persisted-store";

/**
 * Orders placed in this browser session. Guests may open the confirmation page of their own
 * orders (the page shows an address and contact details, so a bare order number isn't enough).
 */
const GUEST_KEY = `${STORAGE_PREFIX}checkout:guest-orders`;
const ATTEMPTS_KEY = `${STORAGE_PREFIX}checkout:attempts`;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: guests then look orders up with their e-mail */
  }
}

export const isSessionOrder = (number: string) => read<string[]>(GUEST_KEY, []).includes(number);

export function rememberSessionOrder(number: string) {
  const orders = read<string[]>(GUEST_KEY, []);
  if (!orders.includes(number)) write(GUEST_KEY, [...orders, number].slice(-20));
}

/** Order number already placed for a checkout attempt (idempotent place order). */
export const orderForAttempt = (attemptId: string): string | null =>
  read<Record<string, string>>(ATTEMPTS_KEY, {})[attemptId] ?? null;

export function rememberAttempt(attemptId: string, number: string) {
  write(ATTEMPTS_KEY, { ...read<Record<string, string>>(ATTEMPTS_KEY, {}), [attemptId]: number });
}
