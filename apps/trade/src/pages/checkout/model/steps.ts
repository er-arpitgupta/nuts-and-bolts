import type { MessageKey } from "@nb/platform/i18n";
import { toDateInputValue } from "@nb/platform/lib/date";
import type { ShippingMethod } from "@/entities/cart";
import { BRANCHES, findBranch, isOpenNow } from "@nb/commerce/location";
import type { PaymentMethod } from "@/entities/order";
import type { Address, Company, User } from "@/entities/user";

/**
 * Checkout state and per-step validation (pure). The page keeps a `CheckoutDraft` (saved in
 * sessionStorage) and the current step in the URL; a step can only be shown once every step
 * before it is valid.
 */

export const CHECKOUT_STEPS = ["delivery", "payment", "review"] as const;
export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

export const PO_MAX_LENGTH = 35;
export const NOTES_MAX_LENGTH = 500;

export interface CheckoutDraft {
  shippingMethod: ShippingMethod;
  shippingAddressId: string | null;
  pickupBranchId: string | null;
  /** yyyy-mm-dd or "" (earliest possible). */
  requestedDate: string;
  /** null = not chosen yet (defaults to "account" when available, else "card"). */
  paymentMethod: PaymentMethod | null;
  poNumber: string;
  notes: string;
  billingSameAsShipping: boolean;
  billingAddressId: string | null;
  acceptTerms: boolean;
}

type DraftField = keyof CheckoutDraft;
export type DraftErrors = Partial<Record<DraftField, MessageKey>>;

export function initialDraft(
  user: Pick<User, "addresses" | "defaultShippingId" | "defaultBillingId" | "preferredBranchId">
): CheckoutDraft {
  const exists = (id: string | null) =>
    id && user.addresses.some((address) => address.id === id) ? id : null;
  const firstAddress = user.addresses[0]?.id ?? null;
  return {
    shippingMethod: "standard",
    shippingAddressId: exists(user.defaultShippingId) ?? firstAddress,
    pickupBranchId: findBranch(user.preferredBranchId)?.id ?? null,
    requestedDate: "",
    paymentMethod: null,
    poNumber: "",
    notes: "",
    billingSameAsShipping: true,
    billingAddressId: exists(user.defaultBillingId) ?? firstAddress,
    acceptTerms: false,
  };
}

/** Reads a saved draft, keeping only well-formed fields on top of `fallback`. */
export function restoreDraft(raw: unknown, fallback: CheckoutDraft): CheckoutDraft {
  if (!raw || typeof raw !== "object") return fallback;
  const saved = raw as Partial<Record<DraftField, unknown>>;
  const pick = <K extends DraftField>(key: K, valid: (value: unknown) => boolean) =>
    (valid(saved[key]) ? saved[key] : fallback[key]) as CheckoutDraft[K];
  const isString = (value: unknown) => typeof value === "string";
  const isNullableString = (value: unknown) => value === null || typeof value === "string";
  return {
    shippingMethod: pick("shippingMethod", (value) =>
      ["standard", "express", "pickup"].includes(value as string)
    ),
    shippingAddressId: pick("shippingAddressId", isNullableString),
    pickupBranchId: pick("pickupBranchId", isNullableString),
    requestedDate: pick("requestedDate", isString),
    paymentMethod: pick(
      "paymentMethod",
      (value) => value === null || value === "account" || value === "card"
    ),
    poNumber: pick("poNumber", isString),
    notes: pick("notes", isString),
    billingSameAsShipping: pick("billingSameAsShipping", (value) => typeof value === "boolean"),
    billingAddressId: pick("billingAddressId", isNullableString),
    // Terms must be accepted again for every order.
    acceptTerms: false,
  };
}

export const parseStep = (raw: string | null): CheckoutStep =>
  CHECKOUT_STEPS.includes(raw as CheckoutStep) ? (raw as CheckoutStep) : "delivery";

export const stepIndex = (step: CheckoutStep) => CHECKOUT_STEPS.indexOf(step);

const findAddress = (addresses: readonly Address[], id: string | null) =>
  addresses.find((address) => address.id === id) ?? null;

/** Shipping and billing addresses the order will use (billing follows shipping when "same"). */
export function resolveAddresses(draft: CheckoutDraft, addresses: readonly Address[]) {
  const shipping =
    draft.shippingMethod === "pickup" ? null : findAddress(addresses, draft.shippingAddressId);
  const billing =
    draft.billingSameAsShipping && draft.shippingMethod !== "pickup"
      ? shipping
      : findAddress(addresses, draft.billingAddressId);
  return { shipping, billing };
}

/** Whether the company can pay "on account" for this total, and why not. */
export function accountPayment(
  company: Pick<Company, "paymentTerms" | "creditLimit"> | null,
  credit: { available: number },
  total: number
): {
  available: boolean;
  reason: "checkout.errors.noTerms" | "checkout.errors.creditLimit" | null;
} {
  if (!company || company.paymentTerms === "PREPAID" || company.creditLimit <= 0)
    return { available: false, reason: "checkout.errors.noTerms" };
  if (total > credit.available) return { available: false, reason: "checkout.errors.creditLimit" };
  return { available: true, reason: null };
}

/** The payment method in effect: the buyer's choice, or on account when possible, else card. */
export function resolvePaymentMethod(
  choice: PaymentMethod | null,
  accountAvailable: boolean
): PaymentMethod {
  if (choice === "card") return "card";
  return accountAvailable ? "account" : "card";
}

/** Today's date as yyyy-mm-dd (local time). */
export const todayInputValue = (now: Date = new Date()) => toDateInputValue(now);

/** The day after a yyyy-mm-dd date (the earliest date a buyer can request). */
export const nextDayInputValue = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + 1);
  return toDateInputValue(date);
};

export function validateDelivery(
  draft: CheckoutDraft,
  { addresses, today }: { addresses: readonly Address[]; today: string }
): DraftErrors {
  const errors: DraftErrors = {};
  if (draft.shippingMethod === "pickup") {
    if (!findBranch(draft.pickupBranchId))
      errors.pickupBranchId = "checkout.validation.chooseBranch";
  } else if (!findAddress(addresses, draft.shippingAddressId)) {
    errors.shippingAddressId = "checkout.validation.chooseAddress";
  }
  if (draft.requestedDate) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(draft.requestedDate) ||
      Number.isNaN(Date.parse(draft.requestedDate))
    )
      errors.requestedDate = "validation.date";
    else if (draft.requestedDate <= today) errors.requestedDate = "validation.futureDate";
  }
  return errors;
}

export function validatePayment(
  draft: CheckoutDraft,
  {
    addresses,
    company,
  }: { addresses: readonly Address[]; company: Pick<Company, "poRequired"> | null }
): DraftErrors {
  const errors: DraftErrors = {};
  const po = draft.poNumber.trim();
  if (company?.poRequired && !po) errors.poNumber = "checkout.errors.poRequired";
  else if (po.length > PO_MAX_LENGTH) errors.poNumber = "validation.tooLong";
  if (draft.notes.trim().length > NOTES_MAX_LENGTH) errors.notes = "validation.tooLong";
  if (!resolveAddresses(draft, addresses).billing)
    errors.billingAddressId = "checkout.validation.chooseBilling";
  return errors;
}

export function validateReview(draft: CheckoutDraft): DraftErrors {
  return draft.acceptTerms ? {} : { acceptTerms: "checkout.validation.acceptTerms" };
}

/** The first step that has errors before `target` (the step the buyer must complete first). */
export function firstBlockingStep(
  target: CheckoutStep,
  results: { delivery: DraftErrors; payment: DraftErrors }
): CheckoutStep | null {
  const index = stepIndex(target);
  if (index > 0 && Object.keys(results.delivery).length) return "delivery";
  if (index > 1 && Object.keys(results.payment).length) return "payment";
  return null;
}

/** Branches with their open/closed state at `now`. */
export const branchesWithState = (now: Date = new Date()) =>
  BRANCHES.map((branch) => ({ branch, open: isOpenNow(branch, now) }));
