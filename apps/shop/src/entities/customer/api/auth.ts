import { create } from "zustand";
import type { MessageKey } from "@nb/platform/i18n";
import { GOOGLE_CLIENT_ID } from "@nb/platform/config/env";
import { simulateLatency } from "@nb/platform/lib/async";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import {
  hashPassword,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  validateName,
  validatePassword,
  verifyPassword,
} from "@nb/commerce/account";
import { parseGoogleCredential } from "@nb/commerce/account/google";
import { findCustomerByEmail, findCustomerByReferral, newCustomerRecord } from "../model/customer";
import { useCustomersStore } from "../model/store";
import type { Customer, MarketingPreferences } from "../model/types";
import { startSession } from "./session";

/**
 * Sign-in, registration and account security against the local customer store (a stand-in for an
 * identity service). Passwords are hashed with PBKDF2; one-time codes live in memory only and are
 * shown in a toast because no e-mail is really sent.
 */

/** Wrong passwords allowed before sign-in is paused for an e-mail address. */
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MS = 60_000;
export const CODE_LENGTH = 6;
export const CODE_TTL_MS = 10 * 60_000;
export const CODE_RESEND_MS = 30_000;
export const MAX_CODE_ATTEMPTS = 5;

type AuthResult =
  | { ok: true; customer: Customer; created: boolean }
  | { ok: false; error: MessageKey; retryAfterMs?: number };

type Failure = Extract<AuthResult, { ok: false }>;
const fail = (error: MessageKey, retryAfterMs?: number): Failure =>
  retryAfterMs === undefined ? { ok: false, error } : { ok: false, error, retryAfterMs };

interface GuardState {
  attempts: Record<string, { failures: number; lockedUntil: number }>;
  setAttempt(email: string, attempt: { failures: number; lockedUntil: number } | null): void;
}

/** Failed sign-ins per e-mail address (kept across reloads so a refresh doesn't reset the limit). */
const useAuthGuardStore = createPersistedStore<GuardState>(
  { name: "auth-guard", partialize: ({ attempts }) => ({ attempts }) },
  (set) => ({
    attempts: {},
    setAttempt: (email, attempt) =>
      set((state) => {
        const { [email]: _previous, ...rest } = state.attempts;
        return { attempts: attempt ? { ...rest, [email]: attempt } : rest };
      }),
  })
);

/** Milliseconds until sign-in is allowed again for this address (0 = now). */
export function lockedFor(email: string, now = Date.now()): number {
  const attempt = useAuthGuardStore.getState().attempts[normalizeEmail(email)];
  return attempt && attempt.lockedUntil > now ? attempt.lockedUntil - now : 0;
}

function recordFailure(email: string, now: number): Failure {
  const guard = useAuthGuardStore.getState();
  const failures = (guard.attempts[email]?.failures ?? 0) + 1;
  if (failures >= MAX_FAILED_ATTEMPTS) {
    guard.setAttempt(email, { failures: 0, lockedUntil: now + LOCKOUT_MS });
    return fail("auth.error.locked", LOCKOUT_MS);
  }
  guard.setAttempt(email, { failures, lockedUntil: 0 });
  return fail("auth.error.invalidCredentials");
}

const customers = () => useCustomersStore.getState();

export async function signInWithPassword(
  { email, password, remember = true }: { email: string; password: string; remember?: boolean },
  now = Date.now()
): Promise<AuthResult> {
  await simulateLatency(450);
  const address = normalizeEmail(email);
  const wait = lockedFor(address, now);
  if (wait > 0) return fail("auth.error.locked", wait);
  const customer = findCustomerByEmail(customers().customers, address);
  if (customer && !customer.passwordHash) return fail("auth.error.noPassword");
  if (!customer || !(await verifyPassword(password, customer.passwordHash)))
    return recordFailure(address, now);
  useAuthGuardStore.getState().setAttempt(address, null);
  startSession(customer, remember, now);
  return { ok: true, customer, created: false };
}

/** Name for an account created without one ("emma.wilson@…" → "Emma Wilson"). */
export function nameFromEmail(email: string): string {
  const local = normalizeEmail(email).split("@")[0] ?? "";
  const words = local
    .split(/[._\-+]+/)
    .filter(Boolean)
    .map((word) => word[0]!.toUpperCase() + word.slice(1));
  return words.join(" ") || local || email;
}

/** Google sign-in: signs in the account with that e-mail, or creates a Google account. */
export async function signInWithGoogle(
  credential: string,
  { remember = true, now = Date.now(), clientId = GOOGLE_CLIENT_ID } = {}
): Promise<AuthResult> {
  const parsed = parseGoogleCredential(credential, { clientId, now });
  if (!parsed.ok) return fail(parsed.error);
  await simulateLatency(300);
  const existing = findCustomerByEmail(customers().customers, parsed.profile.email);
  if (existing) {
    if (!existing.passwordHash && existing.authProvider !== "google")
      customers().update(existing.id, (current) => ({ ...current, authProvider: "google" }));
    startSession(existing, remember, now);
    return { ok: true, customer: existing, created: false };
  }
  const customer = newCustomerRecord(
    { name: parsed.profile.name, email: parsed.profile.email, authProvider: "google" },
    new Date(now)
  );
  customers().add(customer);
  startSession(customer, remember, now);
  return { ok: true, customer, created: true };
}

type CodePurpose = "signin" | "reset";

interface PendingCode {
  code: string;
  expiresAt: number;
  sentAt: number;
  attempts: number;
}

/** One-time codes waiting to be entered (memory only: a reload invalidates them). */
export const useCodeStore = create<{ codes: Record<string, PendingCode> }>(() => ({ codes: {} }));

const codeKey = (email: string, purpose: CodePurpose) => `${purpose}:${normalizeEmail(email)}`;

function randomCode(): string {
  const values = crypto.getRandomValues(new Uint32Array(1));
  return String(values[0]! % 10 ** CODE_LENGTH).padStart(CODE_LENGTH, "0");
}

type CodeResult =
  | { ok: true; code: string | null; expiresAt: number; resendAt: number }
  | { ok: false; error: MessageKey; retryAfterMs?: number };

/**
 * Sends a one-time code by e-mail (simulated: the code is returned so the page can show it). For
 * password resets of unknown addresses nothing is sent, but the answer looks the same.
 */
export async function requestCode(
  email: string,
  purpose: CodePurpose,
  now = Date.now()
): Promise<CodeResult> {
  if (!isValidEmail(email)) return { ok: false, error: "validation.email" };
  const key = codeKey(email, purpose);
  const pending = useCodeStore.getState().codes[key];
  if (pending && pending.sentAt + CODE_RESEND_MS > now)
    return {
      ok: false,
      error: "auth.error.resendWait",
      retryAfterMs: pending.sentAt + CODE_RESEND_MS - now,
    };
  await simulateLatency(400);
  const known = Boolean(findCustomerByEmail(customers().customers, email));
  const code = purpose === "reset" && !known ? null : randomCode();
  if (code)
    useCodeStore.setState((state) => ({
      codes: {
        ...state.codes,
        [key]: { code, expiresAt: now + CODE_TTL_MS, sentAt: now, attempts: 0 },
      },
    }));
  return { ok: true, code, expiresAt: now + CODE_TTL_MS, resendAt: now + CODE_RESEND_MS };
}

const dropCode = (key: string) =>
  useCodeStore.setState((state) => {
    const { [key]: _removed, ...codes } = state.codes;
    return { codes };
  });

/** Checks a code; it can be used once and is dropped after too many wrong tries. */
export function verifyCode(
  email: string,
  code: string,
  purpose: CodePurpose,
  now = Date.now()
): { ok: true } | Failure {
  const key = codeKey(email, purpose);
  const pending = useCodeStore.getState().codes[key];
  if (!pending) return fail("auth.error.codeInvalid");
  if (pending.expiresAt <= now) {
    dropCode(key);
    return fail("auth.error.codeExpired");
  }
  if (pending.code !== code.replace(/\s/g, "")) {
    const attempts = pending.attempts + 1;
    if (attempts >= MAX_CODE_ATTEMPTS) {
      dropCode(key);
      return fail("auth.error.codeAttempts");
    }
    useCodeStore.setState((state) => ({
      codes: { ...state.codes, [key]: { ...pending, attempts } },
    }));
    return fail("auth.error.codeInvalid");
  }
  dropCode(key);
  return { ok: true };
}

/** Passwordless sign-in; an unknown address gets a new passwordless account. */
export async function signInWithCode(
  { email, code, remember = true }: { email: string; code: string; remember?: boolean },
  now = Date.now()
): Promise<AuthResult> {
  await simulateLatency(350);
  const checked = verifyCode(email, code, "signin", now);
  if (!checked.ok) return checked;
  const existing = findCustomerByEmail(customers().customers, email);
  if (existing) {
    startSession(existing, remember, now);
    useAuthGuardStore.getState().setAttempt(existing.email, null);
    return { ok: true, customer: existing, created: false };
  }
  const customer = newCustomerRecord(
    { name: nameFromEmail(email), email, authProvider: "otp" },
    new Date(now)
  );
  customers().add(customer);
  startSession(customer, remember, now);
  return { ok: true, customer, created: true };
}

export interface RegistrationInput {
  name: string;
  email: string;
  password: string;
  marketing?: boolean;
  /** yyyy-mm-dd or "". */
  birthDate?: string;
  referralCode?: string;
  phone?: string;
}

export type RegistrationErrors = Partial<Record<keyof RegistrationInput, MessageKey>>;

/** yyyy-mm-dd between 1900 and today. */
export function birthDateError(value: string, now: Date = new Date()): MessageKey | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))
    return "validation.date";
  const [year] = value.split("-").map(Number) as [number];
  const today = now.toISOString().slice(0, 10);
  if (year < 1900 || value > today) return "auth.error.birthDate";
  return null;
}

export function validateRegistration(
  input: RegistrationInput,
  existing: readonly Customer[],
  now: Date = new Date()
): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const name = validateName(input.name);
  if (name) errors.name = name;
  if (!input.email.trim()) errors.email = "validation.required";
  else if (!isValidEmail(input.email)) errors.email = "validation.email";
  else if (findCustomerByEmail(existing, input.email)) errors.email = "validation.emailTaken";
  const password = validatePassword(input.password)[0];
  if (password) errors.password = password;
  const birthDate = birthDateError(input.birthDate ?? "", now);
  if (birthDate) errors.birthDate = birthDate;
  if (input.phone && !isValidPhone(input.phone)) errors.phone = "validation.phone";
  if (input.referralCode?.trim() && !findCustomerByReferral(existing, input.referralCode))
    errors.referralCode = "auth.error.referralUnknown";
  return errors;
}

type RegistrationResult =
  | { ok: true; customer: Customer; referrer: Customer | null }
  | { ok: false; errors: RegistrationErrors };

/** Creates a password account and signs it in. */
export async function register(
  input: RegistrationInput,
  { remember = true, now = new Date() }: { remember?: boolean; now?: Date } = {}
): Promise<RegistrationResult> {
  const errors = validateRegistration(input, customers().customers, now);
  if (Object.keys(errors).length) return { ok: false, errors };
  const passwordHash = await hashPassword(input.password);
  await simulateLatency(400);
  // Another tab may have registered the address meanwhile.
  if (findCustomerByEmail(customers().customers, input.email))
    return { ok: false, errors: { email: "validation.emailTaken" } };
  const referrer = input.referralCode?.trim()
    ? findCustomerByReferral(customers().customers, input.referralCode)
    : null;
  const marketing: MarketingPreferences = {
    email: Boolean(input.marketing),
    sms: false,
    push: false,
  };
  const customer = newCustomerRecord(
    {
      name: input.name,
      email: input.email,
      passwordHash,
      phone: input.phone?.trim() ?? "",
      birthDate: input.birthDate || null,
      referredBy: referrer?.referralCode ?? null,
      marketing,
    },
    now
  );
  customers().add(customer);
  startSession(customer, remember, now.getTime());
  return { ok: true, customer, referrer };
}

/** Sets a new password with a reset code. */
export async function resetPassword(
  { email, code, password }: { email: string; code: string; password: string },
  now = Date.now()
): Promise<{ ok: true } | Failure> {
  const policy = validatePassword(password)[0];
  if (policy) return fail(policy);
  await simulateLatency(350);
  const checked = verifyCode(email, code, "reset", now);
  if (!checked.ok) return checked;
  const customer = findCustomerByEmail(customers().customers, email);
  if (!customer) return fail("auth.error.codeInvalid");
  const passwordHash = await hashPassword(password);
  customers().update(customer.id, (current) => ({ ...current, passwordHash }));
  useAuthGuardStore.getState().setAttempt(customer.email, null);
  return { ok: true };
}

/** Changes (or, for Google and passwordless accounts, sets) the password. */
export async function changePassword(
  customerId: string,
  { current, next }: { current: string; next: string }
): Promise<{ ok: true } | { ok: false; field: "current" | "next"; error: MessageKey }> {
  const customer = customers().customers.find((candidate) => candidate.id === customerId);
  if (!customer) return { ok: false, field: "current", error: "auth.error.invalidCredentials" };
  const policy = validatePassword(next)[0];
  if (policy) return { ok: false, field: "next", error: policy };
  await simulateLatency(350);
  if (customer.passwordHash) {
    if (!(await verifyPassword(current, customer.passwordHash)))
      return { ok: false, field: "current", error: "auth.error.wrongPassword" };
    if (current === next) return { ok: false, field: "next", error: "validation.passwordSame" };
  }
  const passwordHash = await hashPassword(next);
  customers().update(customerId, (value) => ({ ...value, passwordHash }));
  return { ok: true };
}

export interface ProfileInput {
  name: string;
  email: string;
  phone: string;
  birthDate: string;
}

export type ProfileErrors = Partial<Record<keyof ProfileInput, MessageKey>>;

function validateProfile(
  customerId: string,
  input: ProfileInput,
  existing: readonly Customer[],
  now: Date = new Date()
): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = validateName(input.name);
  if (name) errors.name = name;
  if (!input.email.trim()) errors.email = "validation.required";
  else if (!isValidEmail(input.email)) errors.email = "validation.email";
  else {
    const owner = findCustomerByEmail(existing, input.email);
    if (owner && owner.id !== customerId) errors.email = "validation.emailTaken";
  }
  if (!isValidPhone(input.phone)) errors.phone = "validation.phone";
  const birthDate = birthDateError(input.birthDate, now);
  if (birthDate) errors.birthDate = birthDate;
  return errors;
}

export async function updateProfile(
  customerId: string,
  input: ProfileInput
): Promise<{ ok: true } | { ok: false; errors: ProfileErrors }> {
  const errors = validateProfile(customerId, input, customers().customers);
  if (Object.keys(errors).length) return { ok: false, errors };
  await simulateLatency(300);
  customers().update(customerId, (customer) => ({
    ...customer,
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    phone: input.phone.trim(),
    birthDate: input.birthDate || null,
  }));
  return { ok: true };
}

/** Simulated: a real identity service would revoke the customer's other refresh tokens. */
export async function signOutOtherDevices(): Promise<{ ok: true }> {
  await simulateLatency(500);
  return { ok: true };
}
