import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  cardLabel,
  cvcLength,
  detectBrand,
  expiryLabel,
  formatCardNumber,
  formatExpiryInput,
  isExpired,
  parseExpiry,
  passesLuhn,
  validateCard,
} from "./card";
import { isCardUsable, sortCards, useCustomerCards, usePaymentMethodStore } from "./store";

const NOW = new Date(2026, 11, 17);

describe("card checks", () => {
  it("detects brands from the number prefix", () => {
    expect(detectBrand("4242 4242 4242 4242")).toBe("visa");
    expect(detectBrand("5555555555554444")).toBe("mastercard");
    expect(detectBrand("2223003122003222")).toBe("mastercard");
    expect(detectBrand("378282246310005")).toBe("amex");
    expect(detectBrand("6011111111111117")).toBe("discover");
    expect(detectBrand("3566002020360505")).toBe("jcb");
    expect(detectBrand("36227206271667")).toBe("diners");
    expect(detectBrand("6200000000000005")).toBe("unionpay");
    expect(detectBrand("9999")).toBe("unknown");
    expect(cvcLength("amex")).toBe(4);
    expect(cvcLength("visa")).toBe(3);
  });

  it("validates the Luhn checksum and formats numbers", () => {
    expect(passesLuhn("4242424242424242")).toBe(true);
    expect(passesLuhn("4242424242424241")).toBe(false);
    expect(passesLuhn("4242")).toBe(false);
    expect(formatCardNumber("4242424242424242999")).toBe("4242 4242 4242 4242 999");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(formatCardNumber("")).toBe("");
  });

  it("parses expiry dates and spots expired cards", () => {
    expect(parseExpiry("04/29")).toEqual({ month: 4, year: 2029 });
    expect(parseExpiry("4 / 2029")).toEqual({ month: 4, year: 2029 });
    expect(parseExpiry("13/29")).toBeNull();
    expect(parseExpiry("abc")).toBeNull();
    expect(formatExpiryInput("0429")).toBe("04/29");
    expect(formatExpiryInput("1")).toBe("1");
    expect(isExpired(11, 2026, NOW)).toBe(true);
    expect(isExpired(12, 2026, NOW)).toBe(false);
    expect(expiryLabel(4, 2029)).toBe("04/29");
    expect(cardLabel("visa", "4242")).toBe("Visa •••• 4242");
  });

  it("reports every invalid field", () => {
    expect(
      validateCard(
        { number: "4242 4242 4242 4242", expiry: "04/29", cvc: "123", name: "Emma" },
        NOW
      )
    ).toEqual({});
    expect(validateCard({ number: "", expiry: "", cvc: "", name: " " }, NOW)).toEqual({
      number: "validation.required",
      expiry: "validation.required",
      cvc: "validation.required",
      name: "validation.required",
    });
    expect(
      validateCard({ number: "4242 4242 4242 4241", expiry: "13/29", cvc: "12", name: "E" }, NOW)
    ).toMatchObject({
      number: "payments.card.invalidNumber",
      expiry: "payments.card.invalidExpiry",
      cvc: "payments.card.invalidCvc",
    });
    expect(
      validateCard({ number: "378282246310005", expiry: "01/26", cvc: "123", name: "E" }, NOW)
    ).toMatchObject({ expiry: "payments.card.expired", cvc: "payments.card.invalidCvc" });
    expect(
      validateCard({ number: "4242424242424242", expiry: "01/60", cvc: "123", name: "E" }, NOW)
        .expiry
    ).toBe("payments.card.invalidExpiry");
  });
});

describe("saved cards", () => {
  const base = { customerId: "cus_1", holder: "Emma Wilson", expYear: 2029 };

  it("saves cards without duplicates and keeps one default", () => {
    const store = usePaymentMethodStore.getState();
    const visa = store.save({ ...base, brand: "visa", last4: "4242", expMonth: 4 });
    expect(visa.isDefault).toBe(true);
    const master = usePaymentMethodStore
      .getState()
      .save({ ...base, brand: "mastercard", last4: "4444", expMonth: 8 });
    expect(master.isDefault).toBe(false);
    const again = usePaymentMethodStore
      .getState()
      .save({ ...base, brand: "visa", last4: "4242", expMonth: 4, holder: "E. Wilson" }, true);
    expect(again.id).toBe(visa.id);
    expect(usePaymentMethodStore.getState().cards).toHaveLength(2);

    usePaymentMethodStore.getState().setDefault(master.id);
    usePaymentMethodStore.getState().setDefault("missing");
    const { result } = renderHook(() => ({
      cards: useCustomerCards("cus_1"),
      none: useCustomerCards(undefined),
    }));
    expect(result.current.cards.map((card) => card.last4)).toEqual(["4444", "4242"]);
    expect(result.current.none).toEqual([]);

    usePaymentMethodStore.getState().remove(master.id);
    expect(usePaymentMethodStore.getState().cards[0]!.isDefault).toBe(true);
    usePaymentMethodStore.getState().remove("missing");
    usePaymentMethodStore.getState().removeCustomer("cus_1");
    expect(usePaymentMethodStore.getState().cards).toEqual([]);
    usePaymentMethodStore.getState().replaceAll([visa]);
    expect(sortCards([visa, { ...master, isDefault: false }])[0]!.id).toBe(visa.id);
    expect(isCardUsable({ expMonth: 1, expYear: 2020 }, NOW)).toBe(false);
  });
});
