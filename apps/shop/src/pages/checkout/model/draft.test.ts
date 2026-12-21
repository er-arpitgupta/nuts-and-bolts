import { describe, expect, it } from "vitest";
import { EMPTY_ADDRESS, type Address } from "@nb/commerce/account";
import { BRANCHES } from "@nb/commerce/location";
import { newCustomerRecord } from "@/entities/customer";
import type { SavedCard } from "@/entities/payment-method";
import { EMPTY_CARD } from "@/features/payment/card-form";
import { suggestAddresses } from "./address-suggestions";
import {
  fieldId,
  firstBlockingStep,
  initialDraft,
  needsAgeStep,
  parseStep,
  resolveAddress,
  restoreDraft,
  stepsFor,
  validateAge,
  validateContact,
  validateDelivery,
  validatePayment,
  validateReview,
  type CheckoutDraft,
} from "./draft";
import { paymentFor } from "./payment";

const NOW = new Date(2026, 11, 17, 12);
const TYPED = {
  ...EMPTY_ADDRESS,
  name: "Alex Morgan",
  line1: "350 5th Ave",
  city: "New York",
  region: "NY",
  postalCode: "10118",
};
const HOME: Address = { ...TYPED, id: "adr_home", label: "Home" };
const WORK: Address = { ...TYPED, id: "adr_work", label: "Work", line1: "500 W 2nd St" };
const VALID_CARD = { number: "4242 4242 4242 4242", expiry: "04/30", cvc: "123", name: "Emma" };

const savedCard = (fields: Partial<SavedCard> = {}): SavedCard => ({
  id: "pm_1",
  customerId: "cus_1",
  brand: "visa",
  last4: "4242",
  expMonth: 4,
  expYear: 2099,
  holder: "Emma",
  isDefault: true,
  createdAt: NOW.toISOString(),
  ...fields,
});

const draft = (fields: Partial<CheckoutDraft> = {}): CheckoutDraft => ({
  ...initialDraft(null),
  email: "alex@example.com",
  address: TYPED,
  ...fields,
});

describe("checkout draft", () => {
  it("starts guests empty and prefills customers with their default address and card", () => {
    expect(initialDraft(null, { guestEmail: "guest@example.com" })).toMatchObject({
      email: "guest@example.com",
      addressId: null,
      saveAddress: false,
      payment: "card",
      savedCardId: null,
      acceptTerms: false,
    });
    const emma = newCustomerRecord({
      name: "Emma Stone",
      email: "emma@example.com",
      phone: "+1 512 555 0100",
      birthDate: "1990-05-01",
      addresses: [HOME, WORK],
      defaultAddressId: WORK.id,
    });
    expect(initialDraft(emma, { savedCards: [savedCard()] })).toMatchObject({
      email: "emma@example.com",
      phone: "+1 512 555 0100",
      birthDate: "1990-05-01",
      addressId: WORK.id,
      address: { name: "Emma Stone", phone: "+1 512 555 0100" },
      saveAddress: true,
      payment: "saved",
      savedCardId: "pm_1",
    });
    const expired = savedCard({ expYear: 2020 });
    expect(initialDraft(emma, { savedCards: [expired] })).toMatchObject({ payment: "card" });
    expect(initialDraft({ ...emma, defaultAddressId: null }).addressId).toBe(HOME.id);
  });

  it("restores well-formed saved fields only and never the terms consent", () => {
    const fallback = draft();
    expect(restoreDraft(null, fallback)).toBe(fallback);
    expect(restoreDraft("draft", fallback)).toBe(fallback);
    const restored = restoreDraft(
      {
        email: "emma@example.com",
        method: "teleport",
        payment: "klarna",
        points: -5,
        slotWindow: "12:00-17:00",
        express: "apple_pay",
        acceptTerms: true,
        address: { line1: "1 Main St", city: 42, evil: "<script>" },
      },
      fallback
    );
    expect(restored).toMatchObject({
      attemptId: fallback.attemptId,
      email: "emma@example.com",
      method: "standard",
      payment: "klarna",
      points: 0,
      slotWindow: "12:00-17:00",
      express: "apple_pay",
      acceptTerms: false,
    });
    expect(restored.address).toEqual({ ...TYPED, line1: "1 Main St" });
  });

  it("adds the age check only for age-restricted items without a known adult birth date", () => {
    expect(stepsFor({ ageCheck: false })).toEqual(["contact", "delivery", "payment", "review"]);
    expect(stepsFor({ ageCheck: true })).toEqual([
      "contact",
      "age",
      "delivery",
      "payment",
      "review",
    ]);
    expect(needsAgeStep(false, null, NOW)).toBe(false);
    expect(needsAgeStep(true, null, NOW)).toBe(true);
    expect(needsAgeStep(true, { birthDate: "2010-01-01" }, NOW)).toBe(true);
    expect(needsAgeStep(true, { birthDate: "1990-01-01" }, NOW)).toBe(false);
    const steps = stepsFor({ ageCheck: false });
    expect(parseStep("payment", steps)).toBe("payment");
    expect(parseStep("age", steps)).toBe("contact");
    expect(parseStep(null, steps)).toBe("contact");
  });

  it("validates the contact details and the age", () => {
    expect(validateContact(draft({ email: " " }))).toEqual({ email: "validation.required" });
    expect(validateContact(draft({ email: "alex@", phone: "555 12" }))).toEqual({
      email: "validation.email",
      phone: "validation.phone",
    });
    expect(validateContact(draft())).toEqual({});
    expect(validateAge(draft({ birthDate: "" }), NOW)).toEqual({
      birthDate: "validation.required",
    });
    expect(validateAge(draft({ birthDate: "1990-02-31x" }), NOW)).toEqual({
      birthDate: "validation.date",
    });
    expect(validateAge(draft({ birthDate: "2009-12-18" }), NOW)).toEqual({
      birthDate: "checkout.age.under",
    });
    expect(validateAge(draft({ birthDate: "2008-12-17" }), NOW)).toEqual({});
  });

  it("validates the address, the delivery slot and the pick-up branch", () => {
    const slots = { saved: [HOME], slotDates: ["2026-12-18"] };
    expect(validateDelivery(draft(), slots)).toEqual({});
    expect(validateDelivery(draft({ address: { ...TYPED, line1: " ", city: "" } }), slots)).toEqual(
      { "address.line1": "validation.required", "address.city": "validation.required" }
    );
    expect(validateDelivery(draft({ addressId: "adr_gone" }), slots)).toEqual({
      addressId: "checkout.validation.chooseAddress",
    });
    expect(validateDelivery(draft({ addressId: HOME.id, method: "next_day" }), slots)).toEqual({
      slotDate: "checkout.slot.chooseDate",
      slotWindow: "checkout.slot.chooseWindow",
    });
    expect(
      validateDelivery(
        draft({ method: "next_day", slotDate: "2026-12-18", slotWindow: "08:00-12:00" }),
        slots
      )
    ).toEqual({});
    expect(validateDelivery(draft({ method: "click_collect" }), slots)).toEqual({
      storeId: "checkout.store.choose",
    });
    expect(
      validateDelivery(draft({ method: "click_collect", storeId: BRANCHES[0]!.id }), slots)
    ).toEqual({});
  });

  it("resolves the order's address from the saved list or the form", () => {
    expect(resolveAddress(draft({ addressId: HOME.id }), [HOME])).toBe(HOME);
    expect(resolveAddress(draft({ addressId: "adr_gone" }), [HOME])).toBeNull();
    expect(resolveAddress(draft({ address: { ...TYPED, city: " New York " } }), [])).toEqual({
      ...TYPED,
      id: "checkout",
    });
    expect(resolveAddress(draft({ address: EMPTY_ADDRESS }), [])).toBeNull();
  });

  it("validates the chosen payment method", () => {
    const context = {
      card: EMPTY_CARD,
      cards: [savedCard()],
      country: "US",
      charged: 80,
      now: NOW,
    };
    expect(validatePayment(draft(), { ...context, charged: 0 })).toEqual({});
    expect(validatePayment(draft({ payment: "apple_pay" }), context)).toEqual({});
    expect(validatePayment(draft(), context)).toMatchObject({
      "card.number": expect.any(String),
      "card.expiry": expect.any(String),
      "card.cvc": expect.any(String),
      "card.name": expect.any(String),
    });
    expect(validatePayment(draft(), { ...context, card: VALID_CARD })).toEqual({});
    expect(validatePayment(draft({ payment: "saved", savedCardId: "pm_x" }), context)).toEqual({
      savedCardId: "checkout.validation.chooseCard",
    });
    expect(
      validatePayment(draft({ payment: "saved", savedCardId: "pm_1" }), {
        ...context,
        cards: [savedCard({ expYear: 2020 })],
      })
    ).toEqual({ savedCardId: "payments.card.expired" });
    expect(validatePayment(draft({ payment: "klarna" }), { ...context, charged: 20 })).toEqual({
      payment: "checkout.validation.paymentUnavailable",
    });
    expect(validatePayment(draft({ payment: "upi", upiId: "emma" }), context)).toEqual({
      payment: "checkout.validation.paymentUnavailable",
    });
    expect(
      validatePayment(draft({ payment: "upi", upiId: "emma" }), { ...context, country: "IN" })
    ).toEqual({ upiId: "payments.upi.invalid" });
    expect(validatePayment(draft({ payment: "ideal" }), { ...context, country: "NL" })).toEqual({
      idealBank: "checkout.validation.chooseBank",
    });
    expect(validatePayment(draft({ payment: "cod", method: "click_collect" }), context)).toEqual({
      payment: "checkout.validation.paymentUnavailable",
    });
  });

  it("asks guests for a password when they create an account, and everyone for the terms", () => {
    const guest = { password: "short", guest: true, accountRequired: false, emailTaken: false };
    expect(validateReview(draft({ acceptTerms: true }), guest)).toEqual({});
    expect(validateReview(draft({ createAccount: true }), guest)).toEqual({
      password: expect.any(String),
      acceptTerms: "checkout.validation.acceptTerms",
    });
    expect(
      validateReview(draft({ acceptTerms: true }), {
        ...guest,
        accountRequired: true,
        emailTaken: true,
      })
    ).toEqual({ password: "validation.emailTaken" });
    expect(
      validateReview(draft({ createAccount: true, acceptTerms: true }), {
        ...guest,
        password: "Secret123",
      })
    ).toEqual({});
    expect(validateReview(draft({ acceptTerms: true }), { ...guest, guest: false })).toEqual({});
  });

  it("finds the first step to fix before the one asked for", () => {
    const steps = stepsFor({ ageCheck: false });
    const results = { contact: {}, delivery: { slotDate: "checkout.slot.chooseDate" as const } };
    expect(firstBlockingStep("review", steps, results)).toBe("delivery");
    expect(firstBlockingStep("delivery", steps, results)).toBeNull();
    expect(firstBlockingStep("contact", steps, results)).toBeNull();
    expect(fieldId("address.line1")).toBe("checkout-address-line1");
  });
});

describe("payment detail", () => {
  const context = { card: EMPTY_CARD, cards: [savedCard()], email: " Emma@Example.com " };
  const detail = (fields: Partial<CheckoutDraft>) => paymentFor(draft(fields), context);

  it("keeps the card brand and last four digits only", () => {
    expect(detail({ payment: "saved", savedCardId: "pm_1" })).toEqual({
      method: "card",
      detail: "Visa •••• 4242",
      instalments: 1,
    });
    expect(detail({ payment: "saved", savedCardId: "pm_x" }).detail).toBeNull();
    expect(
      paymentFor(draft(), { ...context, card: { ...VALID_CARD, number: "5555 5555 5555 4444" } })
    ).toEqual({ method: "card", detail: "Mastercard •••• 4444", instalments: 1 });
    expect(detail({ payment: "card" }).detail).toBeNull();
  });

  it("describes wallets, pay later and local methods", () => {
    expect(detail({ payment: "paypal" }).detail).toBe("PayPal (emma@example.com)");
    expect(detail({ payment: "klarna" })).toEqual({
      method: "klarna",
      detail: "Klarna · Pay in 4",
      instalments: 4,
    });
    expect(detail({ payment: "upi", upiId: " emma@okhdfc " }).detail).toBe("UPI · emma@okhdfc");
    expect(detail({ payment: "ideal", idealBank: "ING" }).detail).toBe("iDEAL · ING");
    expect(detail({ payment: "cod" })).toMatchObject({ method: "cod" });
    expect(detail({ payment: "apple_pay" })).toEqual({
      method: "apple_pay",
      detail: "Apple Pay",
      instalments: 1,
    });
  });
});

describe("address suggestions", () => {
  it("matches the start of the words of the street, city or postal code", () => {
    expect(suggestAddresses("aus").map((address) => address.line1)).toEqual([
      "1801 S Congress Ave",
      "500 W 2nd St",
    ]);
    expect(suggestAddresses("1801 congress")).toHaveLength(1);
    expect(suggestAddresses("RIVOLI")[0]).toMatchObject({ city: "Paris", country: "FR" });
    expect(suggestAddresses("10117")[0]).toMatchObject({ city: "Berlin" });
    expect(suggestAddresses("a")).toEqual([]);
    expect(suggestAddresses("   ")).toEqual([]);
    expect(suggestAddresses("zzz")).toEqual([]);
    expect(suggestAddresses("s", 2)).toEqual([]);
    expect(suggestAddresses("st", 2)).toHaveLength(2);
  });
});
