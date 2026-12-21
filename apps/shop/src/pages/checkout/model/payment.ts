import type { PaymentMethod } from "@/entities/order";
import {
  cardLabel,
  detectBrand,
  digitsOnly,
  type CardInput,
  type SavedCard,
} from "@/entities/payment-method";
import { BNPL_INSTALMENTS, isBnpl } from "@/features/payment/payment-rules";
import type { CheckoutDraft } from "./draft";

/** Method name for the order's payment detail (brand names stay untranslated). */
const NAMES: Partial<Record<PaymentMethod, string>> = {
  apple_pay: "Apple Pay",
  google_pay: "Google Pay",
  paypal: "PayPal",
  klarna: "Klarna",
  afterpay: "Afterpay",
  upi: "UPI",
  ideal: "iDEAL",
};

/**
 * The payment as stored on the order: method, a short detail ("Visa •••• 4242", "Klarna · Pay
 * in 4") and the number of instalments. Only the last four card digits are kept.
 */
export function paymentFor(
  draft: Pick<CheckoutDraft, "payment" | "savedCardId" | "upiId" | "idealBank">,
  { card, cards, email }: { card: CardInput; cards: readonly SavedCard[]; email: string }
): { method: PaymentMethod; detail: string | null; instalments: number } {
  switch (draft.payment) {
    case "saved": {
      const saved = cards.find((candidate) => candidate.id === draft.savedCardId);
      return {
        method: "card",
        detail: saved ? cardLabel(saved.brand, saved.last4) : null,
        instalments: 1,
      };
    }
    case "card": {
      const digits = digitsOnly(card.number);
      return {
        method: "card",
        detail: digits ? cardLabel(detectBrand(digits), digits.slice(-4)) : null,
        instalments: 1,
      };
    }
    case "paypal":
      return { method: "paypal", detail: `PayPal (${email.trim().toLowerCase()})`, instalments: 1 };
    case "upi":
      return { method: "upi", detail: `UPI · ${draft.upiId.trim()}`, instalments: 1 };
    case "ideal":
      return { method: "ideal", detail: `iDEAL · ${draft.idealBank}`, instalments: 1 };
    case "cod":
      return { method: "cod", detail: "Cash on delivery", instalments: 1 };
    default:
      return isBnpl(draft.payment)
        ? {
            method: draft.payment,
            detail: `${NAMES[draft.payment]} · Pay in ${BNPL_INSTALMENTS}`,
            instalments: BNPL_INSTALMENTS,
          }
        : { method: draft.payment, detail: NAMES[draft.payment] ?? null, instalments: 1 };
  }
}
