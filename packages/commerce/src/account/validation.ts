import type { MessageKey } from "@nb/platform/i18n";

export const PASSWORD_MIN_LENGTH = 8;
export const NAME_MAX_LENGTH = 80;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normalizeEmail = (email: unknown) =>
  String(email ?? "")
    .trim()
    .toLowerCase();

export const isValidEmail = (email: unknown) => EMAIL_PATTERN.test(normalizeEmail(email));

/** i18n error keys; empty when the password meets the policy (8+ chars, a letter and a digit). */
export function validatePassword(password: unknown): MessageKey[] {
  const value = String(password ?? "");
  const errors: MessageKey[] = [];
  if (value.length < PASSWORD_MIN_LENGTH) errors.push("validation.passwordLength");
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) errors.push("validation.passwordMix");
  return errors;
}

/** 0-4 strength score for the password meter. */
export function passwordStrength(password: string): number {
  let score = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export function validateName(name: unknown): MessageKey | null {
  const value = String(name ?? "").trim();
  if (!value) return "validation.required";
  if (value.length > NAME_MAX_LENGTH) return "validation.tooLong";
  return null;
}

export const isValidPhone = (phone: unknown) => {
  const digits = String(phone ?? "").replace(/\D/g, "");
  return digits.length === 0 || (digits.length >= 7 && digits.length <= 15);
};

export function initials(name: string): string {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export const firstName = (name: string) =>
  String(name ?? "")
    .trim()
    .split(/\s+/)[0] ?? "";
