import { createId } from "@nb/platform/lib/id";
import { normalizeEmail } from "@nb/commerce/account";
import type { Customer } from "./types";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SHORT_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

/** "Emma Wilson" + seed → "EMMA-7F3K" (letters of the first name and four random characters). */
export function referralCodeFor(name: string, random: () => number = Math.random): string {
  const first =
    String(name ?? "")
      .trim()
      .split(/\s+/)[0]
      ?.normalize("NFD")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 6)
      .toUpperCase() || "FRIEND";
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const suffix = Array.from(
    { length: 4 },
    () => alphabet[Math.floor(random() * alphabet.length)]
  ).join("");
  return `${first}-${suffix}`;
}

/** A new customer record with defaults (marketing off, no addresses). */
export function newCustomerRecord(
  fields: Pick<Customer, "name" | "email"> & Partial<Omit<Customer, "id" | "name" | "email">>,
  now: Date = new Date()
): Customer {
  return {
    phone: "",
    passwordHash: null,
    authProvider: "password",
    addresses: [],
    defaultAddressId: null,
    marketing: { email: false, sms: false, push: false },
    birthDate: null,
    referralCode: referralCodeFor(fields.name),
    referredBy: null,
    isOperator: false,
    createdAt: now.toISOString(),
    lastLoginAt: null,
    ...fields,
    id: createId("cus"),
    name: fields.name.trim(),
    email: normalizeEmail(fields.email),
  };
}

export const findCustomerByEmail = (customers: readonly Customer[], email: unknown) => {
  const target = normalizeEmail(email);
  return customers.find((customer) => customer.email === target) ?? null;
};

export const findCustomerByReferral = (customers: readonly Customer[], code: string) => {
  const target = code.trim().toUpperCase();
  return customers.find((customer) => customer.referralCode === target) ?? null;
};

/** Age in whole years on `today` (null without a birth date). */
export function ageOn(birthDate: string | null, today: Date = new Date()): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [year, month, day] = birthDate.split("-").map(Number) as [number, number, number];
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day))
    age -= 1;
  return age;
}

export const ADULT_AGE = 18;
