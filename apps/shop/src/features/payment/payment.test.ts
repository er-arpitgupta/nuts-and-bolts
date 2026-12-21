import { describe, expect, it } from "vitest";
import { CARD_FIELDS, EMPTY_CARD, cardFieldId, cardToSave } from "./card-form";
import {
  CHECKOUT_METHODS,
  instalmentPlan,
  isBnpl,
  isListed,
  isValidUpiId,
  needsThreeDSecure,
  unavailableReason,
} from "./payment-rules";

describe("payment rules", () => {
  const base = { country: "US", fulfilment: "standard", total: 100 } as const;

  it("offers each method only where it works", () => {
    expect(unavailableReason("card", base)).toBeNull();
    expect(unavailableReason("klarna", base)).toBeNull();
    expect(unavailableReason("afterpay", { ...base, total: 34.99 })).toBe("bnplRange");
    expect(unavailableReason("klarna", { ...base, total: 2000.01 })).toBe("bnplRange");
    expect(unavailableReason("upi", base)).toBe("onlyIN");
    expect(unavailableReason("upi", { ...base, country: "IN" })).toBeNull();
    expect(unavailableReason("ideal", base)).toBe("onlyNL");
    expect(unavailableReason("ideal", { ...base, country: "NL" })).toBeNull();
    expect(unavailableReason("cod", base)).toBeNull();
    expect(unavailableReason("cod", { ...base, fulfilment: "click_collect" })).toBe("pickup");
    expect(CHECKOUT_METHODS.filter((method) => isListed(method, "US"))).toEqual([
      "card",
      "paypal",
      "klarna",
      "afterpay",
      "cod",
    ]);
    expect(isListed("upi", "IN")).toBe(true);
    expect(isListed("ideal", "NL")).toBe(true);
    expect([isBnpl("afterpay"), isBnpl("klarna"), isBnpl("card")]).toEqual([true, true, false]);
  });

  it("splits pay later into four payments two weeks apart; the first takes the odd cents", () => {
    const plan = instalmentPlan(100.01, new Date(2026, 11, 17));
    expect(plan.map((instalment) => instalment.amount)).toEqual([25.01, 25, 25, 25]);
    expect(plan.map((instalment) => instalment.number)).toEqual([1, 2, 3, 4]);
    expect(plan.map((instalment) => instalment.due.getDate())).toEqual([17, 31, 14, 28]);
  });

  it("asks for 3-D Secure on card payments over $500 and validates UPI ids", () => {
    expect(needsThreeDSecure("card", 500)).toBe(false);
    expect(needsThreeDSecure("card", 500.01)).toBe(true);
    expect(needsThreeDSecure("paypal", 900)).toBe(false);
    expect(isValidUpiId("emma.s@okhdfc")).toBe(true);
    expect(isValidUpiId(" name@upi ")).toBe(true);
    expect(isValidUpiId("emma")).toBe(false);
    expect(isValidUpiId("@bank")).toBe(false);
  });
});

describe("card form", () => {
  it("keeps only the brand, last digits, expiry and holder of a saved card", () => {
    expect(
      cardToSave({ number: "4242 4242 4242 4242", expiry: "04/30", cvc: "123", name: " Emma " })
    ).toEqual({ brand: "visa", last4: "4242", expMonth: 4, expYear: 2030, holder: "Emma" });
    expect(cardToSave({ ...EMPTY_CARD, number: "4242", expiry: "04/30" })).toBeNull();
    expect(cardToSave({ ...EMPTY_CARD, number: "4242424242424242", expiry: "13/30" })).toBeNull();
    expect(CARD_FIELDS.map((field) => cardFieldId("checkout", field))).toEqual([
      "checkout-card-number",
      "checkout-card-expiry",
      "checkout-card-cvc",
      "checkout-card-name",
    ]);
  });
});
