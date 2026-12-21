import { describe, expect, it } from "vitest";
import type { Address } from "@/entities/user";
import {
  accountPayment,
  firstBlockingStep,
  initialDraft,
  nextDayInputValue,
  parseStep,
  resolveAddresses,
  resolvePaymentMethod,
  restoreDraft,
  validateDelivery,
  validatePayment,
  validateReview,
  type CheckoutDraft,
} from "./steps";

const address = (id: string): Address => ({
  id,
  label: "",
  name: "Dock",
  company: "",
  line1: "1 Main St",
  line2: "",
  city: "Austin",
  region: "TX",
  postalCode: "73301",
  country: "US",
  phone: "",
});

const hq = address("hq");
const warehouse = address("wh");
const user = {
  addresses: [hq, warehouse],
  defaultShippingId: "wh",
  defaultBillingId: "hq",
  preferredBranchId: "790100",
};
const draft = (patch: Partial<CheckoutDraft> = {}): CheckoutDraft => ({
  ...initialDraft(user),
  ...patch,
});
const today = "2026-12-16";

describe("initialDraft / restoreDraft", () => {
  it("starts from the user's default addresses and preferred branch", () => {
    expect(initialDraft(user)).toMatchObject({
      shippingAddressId: "wh",
      billingAddressId: "hq",
      pickupBranchId: "790100",
      paymentMethod: null,
    });
    expect(
      initialDraft({ ...user, defaultShippingId: "gone", preferredBranchId: null })
    ).toMatchObject({ shippingAddressId: "hq", pickupBranchId: null });
  });

  it("restores valid saved fields and never restores accepted terms", () => {
    const restored = restoreDraft(
      { shippingMethod: "pickup", poNumber: "PO-1", paymentMethod: "bitcoin", acceptTerms: true },
      draft()
    );
    expect(restored).toMatchObject({
      shippingMethod: "pickup",
      poNumber: "PO-1",
      paymentMethod: null,
      acceptTerms: false,
    });
    expect(restoreDraft("nonsense", draft())).toEqual(draft());
  });
});

describe("parseStep", () => {
  it("falls back to the first step", () => {
    expect(parseStep("payment")).toBe("payment");
    expect(parseStep("shipping")).toBe("delivery");
    expect(parseStep(null)).toBe("delivery");
  });
});

describe("validateDelivery", () => {
  const context = { addresses: [hq, warehouse], today };

  it("requires a known shipping address or pickup branch", () => {
    expect(validateDelivery(draft(), context)).toEqual({});
    expect(validateDelivery(draft({ shippingAddressId: "x" }), context)).toEqual({
      shippingAddressId: "checkout.validation.chooseAddress",
    });
    expect(
      validateDelivery(draft({ shippingMethod: "pickup", shippingAddressId: null }), context)
    ).toEqual({});
    expect(
      validateDelivery(draft({ shippingMethod: "pickup", pickupBranchId: "nope" }), context)
    ).toEqual({ pickupBranchId: "checkout.validation.chooseBranch" });
  });

  it("accepts only a requested delivery date in the future", () => {
    expect(nextDayInputValue("2026-12-31")).toBe("2027-01-01");
    expect(validateDelivery(draft({ requestedDate: "2026-12-17" }), context)).toEqual({});
    expect(validateDelivery(draft({ requestedDate: today }), context)).toEqual({
      requestedDate: "validation.futureDate",
    });
    expect(validateDelivery(draft({ requestedDate: "17/12/2026" }), context)).toEqual({
      requestedDate: "validation.date",
    });
  });
});

describe("validatePayment", () => {
  const context = { addresses: [hq, warehouse], company: { poRequired: true } };

  it("requires a PO number when the company asks for one", () => {
    expect(validatePayment(draft(), context)).toEqual({ poNumber: "checkout.errors.poRequired" });
    expect(validatePayment(draft({ poNumber: "PO-77" }), context)).toEqual({});
    expect(validatePayment(draft(), { ...context, company: { poRequired: false } })).toEqual({});
    expect(validatePayment(draft({ poNumber: "x".repeat(36) }), context)).toEqual({
      poNumber: "validation.tooLong",
    });
  });

  it("needs a billing address when it differs from shipping or for pickup", () => {
    const pickup = draft({ shippingMethod: "pickup", poNumber: "PO", billingAddressId: null });
    expect(validatePayment(pickup, context)).toEqual({
      billingAddressId: "checkout.validation.chooseBilling",
    });
    expect(validatePayment({ ...pickup, billingAddressId: "hq" }, context)).toEqual({});
  });
});

describe("resolveAddresses", () => {
  it("bills to the shipping address by default", () => {
    expect(resolveAddresses(draft(), [hq, warehouse])).toEqual({
      shipping: warehouse,
      billing: warehouse,
    });
    expect(resolveAddresses(draft({ billingSameAsShipping: false }), [hq, warehouse])).toEqual({
      shipping: warehouse,
      billing: hq,
    });
    expect(resolveAddresses(draft({ shippingMethod: "pickup" }), [hq, warehouse])).toEqual({
      shipping: null,
      billing: hq,
    });
  });
});

describe("payment on account", () => {
  const company = { paymentTerms: "NET30" as const, creditLimit: 1000 };

  it("is unavailable without terms or above the available credit", () => {
    expect(accountPayment(company, { available: 500 }, 400)).toEqual({
      available: true,
      reason: null,
    });
    expect(accountPayment(company, { available: 500 }, 600)).toEqual({
      available: false,
      reason: "checkout.errors.creditLimit",
    });
    expect(accountPayment({ ...company, paymentTerms: "PREPAID" }, { available: 500 }, 1)).toEqual({
      available: false,
      reason: "checkout.errors.noTerms",
    });
    expect(accountPayment(null, { available: 0 }, 1).available).toBe(false);
  });

  it("defaults to on account when possible and falls back to card", () => {
    expect(resolvePaymentMethod(null, true)).toBe("account");
    expect(resolvePaymentMethod(null, false)).toBe("card");
    expect(resolvePaymentMethod("account", false)).toBe("card");
    expect(resolvePaymentMethod("card", true)).toBe("card");
  });
});

describe("step gating", () => {
  it("requires terms on review and blocks later steps until earlier ones are valid", () => {
    expect(validateReview(draft())).toEqual({ acceptTerms: "checkout.validation.acceptTerms" });
    expect(validateReview(draft({ acceptTerms: true }))).toEqual({});
    const delivery = { shippingAddressId: "checkout.validation.chooseAddress" as const };
    expect(firstBlockingStep("delivery", { delivery, payment: {} })).toBeNull();
    expect(firstBlockingStep("review", { delivery, payment: {} })).toBe("delivery");
    expect(
      firstBlockingStep("review", {
        delivery: {},
        payment: { poNumber: "checkout.errors.poRequired" },
      })
    ).toBe("payment");
    expect(
      firstBlockingStep("payment", {
        delivery: {},
        payment: { poNumber: "checkout.errors.poRequired" },
      })
    ).toBeNull();
  });
});
