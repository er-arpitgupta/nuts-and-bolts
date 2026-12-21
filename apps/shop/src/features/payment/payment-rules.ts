import { fromCents, toCents } from "@nb/platform/lib/money";
import { addDays } from "@nb/platform/lib/date";
import type { FulfilmentMethod, PaymentMethod } from "@/entities/order";

/** Payment options of the checkout and when each is offered (pure). */

/** Methods the customer picks (gift cards and points are tenders on top of these). */
export const CHECKOUT_METHODS = [
  "card",
  "paypal",
  "klarna",
  "afterpay",
  "upi",
  "ideal",
  "cod",
] as const satisfies readonly PaymentMethod[];
export type CheckoutMethod = (typeof CHECKOUT_METHODS)[number];

/** Wallets offered as express checkout buttons (they also fill in contact and address). */
export const EXPRESS_WALLETS = [
  "apple_pay",
  "google_pay",
  "paypal",
] as const satisfies readonly PaymentMethod[];
export type ExpressWallet = (typeof EXPRESS_WALLETS)[number];

export const BNPL_MIN = 35;
export const BNPL_MAX = 2000;
export const BNPL_INSTALMENTS = 4;
const BNPL_INTERVAL_DAYS = 14;
/** Card payments above this amount need 3-D Secure (strong customer authentication). */
const THREE_DS_THRESHOLD = 500;
/** Code accepted by the simulated 3-D Secure page. */
export const THREE_DS_DEMO_CODE = "123456";

export const IDEAL_BANKS = [
  "ABN AMRO",
  "ASN Bank",
  "bunq",
  "ING",
  "Knab",
  "Rabobank",
  "RegioBank",
  "Revolut",
  "SNS",
  "Triodos Bank",
] as const;

/** Why a method isn't offered (messages: `payments.bnpl.unavailable`, `payments.onlyIn`…). */
type Unavailable = "bnplRange" | "onlyIN" | "onlyNL" | "pickup" | null;

export function unavailableReason(
  method: CheckoutMethod,
  { country, fulfilment, total }: { country: string; fulfilment: FulfilmentMethod; total: number }
): Unavailable {
  switch (method) {
    case "klarna":
    case "afterpay":
      return total < BNPL_MIN || total > BNPL_MAX ? "bnplRange" : null;
    case "upi":
      return country === "IN" ? null : "onlyIN";
    case "ideal":
      return country === "NL" ? null : "onlyNL";
    case "cod":
      return fulfilment === "click_collect" ? "pickup" : null;
    default:
      return null;
  }
}

/** Country-specific methods are only listed for that country. */
export const isListed = (method: CheckoutMethod, country: string) =>
  method === "upi" ? country === "IN" : method === "ideal" ? country === "NL" : true;

export const isBnpl = (method: string): method is "klarna" | "afterpay" =>
  method === "klarna" || method === "afterpay";

interface Instalment {
  number: number;
  amount: number;
  due: Date;
}

/** Four payments two weeks apart; the first one absorbs any rounding cents. */
export function instalmentPlan(
  total: number,
  start: Date,
  count = BNPL_INSTALMENTS,
  intervalDays = BNPL_INTERVAL_DAYS
): Instalment[] {
  const cents = toCents(total);
  const share = Math.floor(cents / count);
  return Array.from({ length: count }, (_, index) => ({
    number: index + 1,
    amount: fromCents(index === 0 ? cents - share * (count - 1) : share),
    due: addDays(start, index * intervalDays),
  }));
}

export const needsThreeDSecure = (method: string, charged: number) =>
  method === "card" && charged > THREE_DS_THRESHOLD;

const UPI_PATTERN = /^[a-z0-9._-]{2,256}@[a-z][a-z0-9.-]{1,63}$/i;
export const isValidUpiId = (value: string) => UPI_PATTERN.test(value.trim());
