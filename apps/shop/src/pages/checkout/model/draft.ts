import type { MessageKey } from "@nb/platform/i18n";
import { createId } from "@nb/platform/lib/id";
import {
  EMPTY_ADDRESS,
  isValidEmail,
  isValidPhone,
  validateAddress,
  validatePassword,
  type Address,
  type AddressInput,
} from "@nb/commerce/account";
import { findBranch } from "@nb/commerce/location";
import {
  DELIVERY_WINDOWS,
  FULFILMENT_METHODS,
  shippingMethodOf,
  type DeliveryWindow,
} from "@/entities/cart";
import { ADULT_AGE, ageOn, type Customer } from "@/entities/customer";
import type { FulfilmentMethod } from "@/entities/order";
import { isExpired, validateCard, type CardInput, type SavedCard } from "@/entities/payment-method";
import {
  CHECKOUT_METHODS,
  EXPRESS_WALLETS,
  isValidUpiId,
  unavailableReason,
  type CheckoutMethod,
  type ExpressWallet,
} from "@/features/payment/payment-rules";

/**
 * Checkout state and per-step validation (pure). The page keeps a `CheckoutDraft` in
 * sessionStorage (never card numbers, security codes or passwords) and the step in the URL; a
 * step opens only when every step before it is valid.
 */

const CHECKOUT_STEPS = ["contact", "age", "delivery", "payment", "review"] as const;
export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

/** Saved card, or a method of the list; wallets come from express checkout. */
type PaymentChoice = CheckoutMethod | "saved" | "apple_pay" | "google_pay";

export interface CheckoutDraft {
  /** Idempotency key of this checkout (placing twice returns the same order). */
  attemptId: string;
  email: string;
  phone: string;
  marketing: boolean;
  /** yyyy-mm-dd, for age-restricted items. */
  birthDate: string;
  method: FulfilmentMethod;
  /** Saved address in use (customers); null = the address typed below. */
  addressId: string | null;
  address: AddressInput;
  saveAddress: boolean;
  slotDate: string;
  slotWindow: DeliveryWindow | "";
  storeId: string | null;
  payment: PaymentChoice;
  savedCardId: string | null;
  saveCard: boolean;
  upiId: string;
  idealBank: string;
  /** Points to redeem (capped by the totals). */
  points: number;
  createAccount: boolean;
  /** Wallet that filled the contact and address (express checkout). */
  express: ExpressWallet | null;
  acceptTerms: boolean;
}

export type DraftErrors = Partial<Record<string, MessageKey>>;

export function initialDraft(
  customer: Customer | null,
  {
    guestEmail = "",
    savedCards = [],
  }: { guestEmail?: string; savedCards?: readonly SavedCard[] } = {}
): CheckoutDraft {
  const defaultAddress =
    customer?.addresses.find((address) => address.id === customer.defaultAddressId) ??
    customer?.addresses[0] ??
    null;
  const card = savedCards.find(
    (saved) => saved.isDefault && !isExpired(saved.expMonth, saved.expYear)
  );
  return {
    attemptId: createId("chk"),
    email: customer?.email ?? guestEmail,
    phone: customer?.phone ?? "",
    marketing: false,
    birthDate: customer?.birthDate ?? "",
    method: "standard",
    addressId: defaultAddress?.id ?? null,
    address: { ...EMPTY_ADDRESS, name: customer?.name ?? "", phone: customer?.phone ?? "" },
    saveAddress: Boolean(customer),
    slotDate: "",
    slotWindow: "",
    storeId: null,
    payment: card ? "saved" : "card",
    savedCardId: card?.id ?? null,
    saveCard: false,
    upiId: "",
    idealBank: "",
    points: 0,
    createAccount: false,
    express: null,
    acceptTerms: false,
  };
}

const PAYMENT_CHOICES: readonly PaymentChoice[] = [
  ...CHECKOUT_METHODS,
  "saved",
  "apple_pay",
  "google_pay",
];

/** Reads a saved draft, keeping only well-formed fields on top of `fallback`. */
export function restoreDraft(raw: unknown, fallback: CheckoutDraft): CheckoutDraft {
  if (!raw || typeof raw !== "object") return fallback;
  const saved = raw as Partial<Record<keyof CheckoutDraft, unknown>>;
  const pick = <K extends keyof CheckoutDraft>(key: K, valid: (value: unknown) => boolean) =>
    (valid(saved[key]) ? saved[key] : fallback[key]) as CheckoutDraft[K];
  const isString = (value: unknown) => typeof value === "string";
  const isBoolean = (value: unknown) => typeof value === "boolean";
  const isNullableString = (value: unknown) => value === null || typeof value === "string";
  const address =
    saved.address && typeof saved.address === "object"
      ? Object.fromEntries(
          Object.keys(EMPTY_ADDRESS).map((key) => {
            const value = (saved.address as Record<string, unknown>)[key];
            return [
              key,
              typeof value === "string" ? value : fallback.address[key as keyof AddressInput],
            ];
          })
        )
      : fallback.address;
  return {
    attemptId: pick("attemptId", isString),
    email: pick("email", isString),
    phone: pick("phone", isString),
    marketing: pick("marketing", isBoolean),
    birthDate: pick("birthDate", isString),
    method: pick("method", (value) => FULFILMENT_METHODS.includes(value as FulfilmentMethod)),
    addressId: pick("addressId", isNullableString),
    address: address as AddressInput,
    saveAddress: pick("saveAddress", isBoolean),
    slotDate: pick("slotDate", isString),
    slotWindow: pick(
      "slotWindow",
      (value) => value === "" || DELIVERY_WINDOWS.includes(value as DeliveryWindow)
    ),
    storeId: pick("storeId", isNullableString),
    payment: pick("payment", (value) => PAYMENT_CHOICES.includes(value as PaymentChoice)),
    savedCardId: pick("savedCardId", isNullableString),
    saveCard: pick("saveCard", isBoolean),
    upiId: pick("upiId", isString),
    idealBank: pick("idealBank", isString),
    points: pick("points", (value) => typeof value === "number" && value >= 0),
    createAccount: pick("createAccount", isBoolean),
    express: pick(
      "express",
      (value) => value === null || EXPRESS_WALLETS.includes(value as ExpressWallet)
    ),
    // Terms are accepted again for every order.
    acceptTerms: false,
  };
}

export const parseStep = (raw: string | null, steps: readonly CheckoutStep[]): CheckoutStep =>
  steps.includes(raw as CheckoutStep) ? (raw as CheckoutStep) : steps[0]!;

/** The steps this checkout needs (the age check only for age-restricted items). */
export function stepsFor({ ageCheck }: { ageCheck: boolean }): CheckoutStep[] {
  return CHECKOUT_STEPS.filter((step) => step !== "age" || ageCheck);
}

/** Age check is needed when the cart has age-restricted items and no stored 18+ birth date. */
export function needsAgeStep(
  hasRestricted: boolean,
  customer: Pick<Customer, "birthDate"> | null,
  today: Date
) {
  if (!hasRestricted) return false;
  const age = ageOn(customer?.birthDate ?? null, today);
  return age === null || age < ADULT_AGE;
}

/** The address the order uses: a saved one or the typed one. */
export function resolveAddress(draft: CheckoutDraft, saved: readonly Address[]): Address | null {
  if (draft.addressId) return saved.find((address) => address.id === draft.addressId) ?? null;
  const trimmed = Object.fromEntries(
    Object.entries(draft.address).map(([key, value]) => [key, String(value).trim()])
  ) as AddressInput;
  return Object.keys(validateAddress(trimmed)).length ? null : { ...trimmed, id: "checkout" };
}

export function validateContact(draft: CheckoutDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (!draft.email.trim()) errors.email = "validation.required";
  else if (!isValidEmail(draft.email)) errors.email = "validation.email";
  if (!isValidPhone(draft.phone)) errors.phone = "validation.phone";
  return errors;
}

export function validateAge(draft: CheckoutDraft, today: Date): DraftErrors {
  if (!draft.birthDate) return { birthDate: "validation.required" };
  const age = ageOn(draft.birthDate, today);
  if (age === null || Number.isNaN(Date.parse(draft.birthDate)))
    return { birthDate: "validation.date" };
  if (age < ADULT_AGE) return { birthDate: "checkout.age.under" };
  return {};
}

export function validateDelivery(
  draft: CheckoutDraft,
  { saved, slotDates }: { saved: readonly Address[]; slotDates: readonly string[] }
): DraftErrors {
  const errors: DraftErrors = {};
  if (draft.addressId) {
    if (!saved.some((address) => address.id === draft.addressId))
      errors.addressId = "checkout.validation.chooseAddress";
  } else {
    const trimmed = Object.fromEntries(
      Object.entries(draft.address).map(([key, value]) => [key, String(value).trim()])
    ) as AddressInput;
    for (const [field, error] of Object.entries(validateAddress(trimmed)))
      errors[`address.${field}`] = error;
  }
  if (shippingMethodOf(draft.method).slots) {
    if (!slotDates.includes(draft.slotDate)) errors.slotDate = "checkout.slot.chooseDate";
    if (!draft.slotWindow) errors.slotWindow = "checkout.slot.chooseWindow";
  }
  if (draft.method === "click_collect" && !findBranch(draft.storeId))
    errors.storeId = "checkout.store.choose";
  return errors;
}

export function validatePayment(
  draft: CheckoutDraft,
  {
    card,
    cards,
    country,
    charged,
    now,
  }: {
    card: CardInput;
    cards: readonly SavedCard[];
    country: string;
    /** Amount left for the payment method after gift cards and points. */
    charged: number;
    now: Date;
  }
): DraftErrors {
  if (charged <= 0) return {};
  const errors: DraftErrors = {};
  switch (draft.payment) {
    case "apple_pay":
    case "google_pay":
      return {};
    case "saved": {
      const saved = cards.find((candidate) => candidate.id === draft.savedCardId);
      if (!saved) errors.savedCardId = "checkout.validation.chooseCard";
      else if (isExpired(saved.expMonth, saved.expYear, now))
        errors.savedCardId = "payments.card.expired";
      return errors;
    }
    case "card":
      for (const [field, error] of Object.entries(validateCard(card, now)))
        errors[`card.${field}`] = error;
      return errors;
    default: {
      if (unavailableReason(draft.payment, { country, fulfilment: draft.method, total: charged }))
        return { payment: "checkout.validation.paymentUnavailable" };
      if (draft.payment === "upi" && !isValidUpiId(draft.upiId))
        errors.upiId = "payments.upi.invalid";
      if (draft.payment === "ideal" && !draft.idealBank)
        errors.idealBank = "checkout.validation.chooseBank";
      return errors;
    }
  }
}

export function validateReview(
  draft: CheckoutDraft,
  {
    password,
    guest,
    accountRequired,
    emailTaken,
  }: {
    password: string;
    guest: boolean;
    accountRequired: boolean;
    emailTaken: boolean;
  }
): DraftErrors {
  const errors: DraftErrors = {};
  if (guest && (draft.createAccount || accountRequired) && !emailTaken) {
    const problem = validatePassword(password)[0];
    if (problem) errors.password = problem;
  }
  if (guest && accountRequired && emailTaken) errors.password = "validation.emailTaken";
  if (!draft.acceptTerms) errors.acceptTerms = "checkout.validation.acceptTerms";
  return errors;
}

/** The first step with errors before `target` (where the customer must go first). */
export function firstBlockingStep(
  target: CheckoutStep,
  steps: readonly CheckoutStep[],
  results: Partial<Record<CheckoutStep, DraftErrors>>
): CheckoutStep | null {
  const index = steps.indexOf(target);
  for (const step of steps.slice(0, Math.max(index, 0)))
    if (Object.keys(results[step] ?? {}).length) return step;
  return null;
}

/** DOM id of a draft field ("address.line1" → "checkout-address-line1"). */
export const fieldId = (key: string) => `checkout-${key.replace(/\./g, "-")}`;
