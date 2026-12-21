import type { Message } from "@nb/platform/i18n";

/** Password field: strength meter and policy checklist. */
export default {
  "auth.password.strength": "Password strength: {level}",
  "auth.password.level0": "Too weak",
  "auth.password.level1": "Weak",
  "auth.password.level2": "Fair",
  "auth.password.level3": "Good",
  "auth.password.level4": "Strong",
  "auth.password.policyTitle": "Password requirements",
  "auth.password.policyLength": "At least {count} characters",
  "auth.password.policyMix": "Letters and numbers",
  "auth.password.met": "(done)",
  "auth.password.notMet": "(not yet)",
  "auth.googleInvalid": "Google sign-in failed. Please try again.",
  "auth.googleExpired": "The Google sign-in expired. Please try again.",
  "auth.googleUnverified": "Your Google email address isn't verified.",
  "auth.google.unavailable":
    "Google sign-in isn't available right now. Use your email and password instead.",
  "auth.google.loading": "Loading Google sign-in…",
} satisfies Record<`auth.${string}`, Message>;
