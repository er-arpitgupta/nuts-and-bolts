import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { logout, startSession, startSessionWatch } from "../api/session";
import {
  ADULT_AGE,
  ageOn,
  findCustomerByEmail,
  findCustomerByReferral,
  newCustomerRecord,
  referralCodeFor,
} from "./customer";
import { getCurrentCustomer, getCustomer, useCurrentCustomer, useIsOperator } from "./hooks";
import { useCustomersStore, useGuestStore, useSessionStore } from "./store";

describe("customer records", () => {
  it("builds a referral code from the first name", () => {
    expect(referralCodeFor("Émilie Durand", () => 0)).toBe("EMILIE-AAAA");
    expect(referralCodeFor("  ", () => 0.999)).toMatch(/^FRIEND-[A-Z2-9]{4}$/);
  });

  it("creates customers with defaults and a normalised e-mail", () => {
    const customer = newCustomerRecord({ name: "  Emma Wilson ", email: " Emma@Example.COM " });
    expect(customer).toMatchObject({
      name: "Emma Wilson",
      email: "emma@example.com",
      authProvider: "password",
      isOperator: false,
      marketing: { email: false, sms: false, push: false },
    });
    expect(customer.id).toMatch(/^cus_/);
    expect(customer.referralCode).toMatch(/^EMMA-/);
  });

  it("finds customers by e-mail and referral code", () => {
    const customers = [
      newCustomerRecord({ name: "Emma", email: "emma@example.com", referralCode: "EMMA-1234" }),
    ];
    expect(findCustomerByEmail(customers, "EMMA@example.com ")?.name).toBe("Emma");
    expect(findCustomerByEmail(customers, "nobody@example.com")).toBeNull();
    expect(findCustomerByReferral(customers, " emma-1234 ")?.name).toBe("Emma");
    expect(findCustomerByReferral(customers, "NOPE")).toBeNull();
  });

  it("computes ages for the 18+ check", () => {
    const today = new Date(2026, 11, 17);
    expect(ageOn("2008-12-17", today)).toBe(ADULT_AGE);
    expect(ageOn("2008-12-18", today)).toBe(17);
    expect(ageOn("2008-11-30", today)).toBe(18);
    expect(ageOn(null, today)).toBeNull();
    expect(ageOn("17/12/2008", today)).toBeNull();
  });
});

describe("sessions", () => {
  const customer = newCustomerRecord({ name: "Emma", email: "emma@example.com", isOperator: true });

  it("signs in, exposes the current customer and signs out", () => {
    useCustomersStore.getState().replaceAll([customer]);
    startSession(customer, false);
    expect(getCurrentCustomer()?.id).toBe(customer.id);
    expect(getCustomer(customer.id)?.lastLoginAt).not.toBeNull();
    const { result } = renderHook(() => ({
      customer: useCurrentCustomer(),
      operator: useIsOperator(),
    }));
    expect(result.current.customer?.email).toBe("emma@example.com");
    expect(result.current.operator).toBe(true);
    logout();
    expect(getCurrentCustomer()).toBeNull();
    expect(getCustomer("missing")).toBeNull();
  });

  it("ends expired sessions", () => {
    useCustomersStore.getState().replaceAll([customer]);
    startSession(customer, true, Date.now() - 60 * 24 * 60 * 60 * 1000);
    expect(getCurrentCustomer()).toBeNull();
    const stop = startSessionWatch();
    expect(useSessionStore.getState().session).toBeNull();
    document.dispatchEvent(new Event("visibilitychange"));
    stop();
  });

  it("updates and removes customers, and remembers the guest e-mail", () => {
    useCustomersStore.getState().replaceAll([]);
    useCustomersStore.getState().add(customer);
    useCustomersStore.getState().update(customer.id, (current) => ({ ...current, phone: "123" }));
    useCustomersStore.getState().update("other", (current) => ({ ...current, phone: "x" }));
    expect(getCustomer(customer.id)?.phone).toBe("123");
    useCustomersStore.getState().remove(customer.id);
    expect(useCustomersStore.getState().customers).toEqual([]);
    useGuestStore.getState().setEmail("guest@example.com");
    expect(useGuestStore.getState().email).toBe("guest@example.com");
  });
});
