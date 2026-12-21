import { simulateLatency } from "@nb/platform/lib/async";
import { createId } from "@nb/platform/lib/id";
import type { MessageKey } from "@nb/platform/i18n";
import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  validateName,
  validatePassword,
  verifyPassword,
} from "@nb/commerce/account";
import { findUserByEmail, SESSION_TTL_MS, SHORT_SESSION_TTL_MS } from "../model/rules";
import { useAccountsStore, useSessionStore } from "../model/store";
import type { User } from "../model/types";

export type FieldErrors = Partial<Record<string, MessageKey>>;
export type AuthResult =
  { ok: true; user: User } | { ok: false; error?: MessageKey; fieldErrors?: FieldErrors };

function startSession(user: User, remember = true) {
  useSessionStore.getState().setSession({
    userId: user.id,
    expiresAt: Date.now() + (remember ? SESSION_TTL_MS : SHORT_SESSION_TTL_MS),
  });
  useAccountsStore
    .getState()
    .updateUser(user.id, (current) => ({ ...current, lastLoginAt: new Date().toISOString() }));
}

/** Clears an expired session now and every minute (so other tabs and idle pages log out too). */
export function startSessionWatch(): () => void {
  const check = () => {
    const { session, setSession } = useSessionStore.getState();
    if (session && session.expiresAt <= Date.now()) setSession(null);
  };
  check();
  const timer = setInterval(check, 60_000);
  return () => clearInterval(timer);
}

export function newUserRecord(
  fields: Partial<User> & Pick<User, "name" | "email" | "companyId">
): User {
  return {
    id: createId("usr"),
    passwordHash: null,
    role: "buyer",
    isSuperAdmin: false,
    isActive: true,
    jobTitle: "",
    phone: "",
    orderLimit: null,
    addresses: [],
    defaultShippingId: null,
    defaultBillingId: null,
    preferredBranchId: null,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    ...fields,
    email: normalizeEmail(fields.email),
    name: fields.name.trim(),
  };
}

/**
 * Email and password sign-in (trade accounts have no social login). Accounts without a password
 * (imported from the previous store or created through Google before it was retired) must set one
 * through a password reset first.
 */
export async function login(input: {
  email: string;
  password: string;
  remember?: boolean;
}): Promise<AuthResult> {
  await simulateLatency();
  const user = findUserByEmail(useAccountsStore.getState().users, input.email);
  if (user && !user.passwordHash)
    return { ok: false, error: user.isActive ? "auth.passwordNotSet" : "auth.deactivated" };
  if (!user || !(await verifyPassword(input.password, user.passwordHash)))
    return { ok: false, error: "auth.invalidCredentials" };
  if (!user.isActive) return { ok: false, error: "auth.deactivated" };
  startSession(user, input.remember ?? true);
  return { ok: true, user };
}

export function logout(): void {
  useSessionStore.getState().setSession(null);
}

/** Accounts without a password yet may set a first one without entering a current password. */
export async function changePassword(
  userId: string,
  input: { currentPassword: string; newPassword: string; confirmPassword: string }
): Promise<{ ok: boolean; fieldErrors?: FieldErrors }> {
  const user = useAccountsStore.getState().users.find((item) => item.id === userId);
  if (!user) return { ok: false, fieldErrors: { form: "auth.sessionExpired" } };
  const fieldErrors: FieldErrors = {};
  if (user.passwordHash && !(await verifyPassword(input.currentPassword, user.passwordHash)))
    fieldErrors.currentPassword = "auth.wrongPassword";
  const policy = validatePassword(input.newPassword);
  if (policy.length) fieldErrors.newPassword = policy[0];
  else if (user.passwordHash && input.newPassword === input.currentPassword)
    fieldErrors.newPassword = "validation.passwordSame";
  if (input.newPassword !== input.confirmPassword)
    fieldErrors.confirmPassword = "validation.passwordMatch";
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

  const passwordHash = await hashPassword(input.newPassword);
  useAccountsStore.getState().updateUser(userId, (current) => ({ ...current, passwordHash }));
  return { ok: true };
}

/** Always "succeeds" so the response does not reveal which e-mails have accounts. */
export async function requestPasswordReset(
  email: string
): Promise<{ ok: boolean; error?: MessageKey }> {
  if (!isValidEmail(email)) return { ok: false, error: "validation.email" };
  await simulateLatency(600);
  return { ok: true };
}

export function updateProfile(
  userId: string,
  patch: Partial<Pick<User, "name" | "phone" | "jobTitle" | "preferredBranchId">>
): { ok: boolean; fieldErrors?: FieldErrors } {
  if (patch.name !== undefined) {
    const error = validateName(patch.name);
    if (error) return { ok: false, fieldErrors: { name: error } };
  }
  useAccountsStore.getState().updateUser(userId, (user) => ({
    ...user,
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : user.name,
  }));
  return { ok: true };
}
