import { describe, expect, it } from "vitest";
import { hashPassword } from "@nb/commerce/account";
import { newCustomerRecord } from "../model/customer";
import { getCurrentCustomer } from "../model/hooks";
import { useCustomersStore } from "../model/store";
import {
  CODE_RESEND_MS,
  CODE_TTL_MS,
  LOCKOUT_MS,
  MAX_CODE_ATTEMPTS,
  MAX_FAILED_ATTEMPTS,
  birthDateError,
  changePassword,
  lockedFor,
  nameFromEmail,
  register,
  requestCode,
  resetPassword,
  signInWithCode,
  signInWithGoogle,
  signInWithPassword,
  signOutOtherDevices,
  updateProfile,
  useCodeStore,
  validateRegistration,
  verifyCode,
} from "./auth";

const PASSWORD = "Demo1234";

async function seed() {
  const passwordHash = await hashPassword(PASSWORD);
  const emma = newCustomerRecord({
    name: "Emma Wilson",
    email: "emma@example.com",
    passwordHash,
    referralCode: "EMMA-7F3K",
  });
  const sofia = {
    ...newCustomerRecord({ name: "Sofia Garcia", email: "sofia@example.com" }),
    authProvider: "google" as const,
  };
  useCustomersStore.getState().replaceAll([emma, sofia]);
  return { emma, sofia };
}

/** An unsigned Google ID token with the given claims (the signature is checked server-side). */
const googleToken = (claims: Record<string, unknown>) =>
  `x.${btoa(JSON.stringify(claims)).replace(/=+$/, "")}.y`;

describe("password sign-in", () => {
  it("signs in with the right password and pauses after repeated failures", async () => {
    const { emma } = await seed();
    const now = Date.now();
    const ok = await signInWithPassword({ email: " EMMA@example.com ", password: PASSWORD }, now);
    expect(ok.ok && ok.customer.id).toBe(emma.id);
    expect(getCurrentCustomer()?.id).toBe(emma.id);

    for (let attempt = 1; attempt < MAX_FAILED_ATTEMPTS; attempt += 1) {
      const result = await signInWithPassword({ email: emma.email, password: "wrong" }, now);
      expect(result).toEqual({ ok: false, error: "auth.error.invalidCredentials" });
    }
    const locked = await signInWithPassword({ email: emma.email, password: "wrong" }, now);
    expect(locked).toEqual({ ok: false, error: "auth.error.locked", retryAfterMs: LOCKOUT_MS });
    const stillLocked = await signInWithPassword(
      { email: emma.email, password: PASSWORD },
      now + 1000
    );
    expect(stillLocked.ok).toBe(false);
    expect(lockedFor(emma.email, now + 1000)).toBe(LOCKOUT_MS - 1000);
    const later = await signInWithPassword(
      { email: emma.email, password: PASSWORD, remember: false },
      now + LOCKOUT_MS + 1
    );
    expect(later.ok).toBe(true);
  });

  it("tells Google and passwordless accounts to use their method, and rejects strangers", async () => {
    await seed();
    expect(await signInWithPassword({ email: "sofia@example.com", password: PASSWORD })).toEqual({
      ok: false,
      error: "auth.error.noPassword",
    });
    expect((await signInWithPassword({ email: "nobody@example.com", password: PASSWORD })).ok).toBe(
      false
    );
  });
});

describe("Google sign-in", () => {
  const claims = (email: string, extra: Record<string, unknown> = {}) => ({
    aud: "client",
    iss: "https://accounts.google.com",
    exp: Math.floor(Date.now() / 1000) + 600,
    email,
    email_verified: true,
    name: "Noah Smith",
    ...extra,
  });

  it("links existing accounts and creates new Google accounts", async () => {
    const { emma, sofia } = await seed();
    const linked = await signInWithGoogle(googleToken(claims(emma.email)), { clientId: "client" });
    expect(linked.ok && [linked.customer.id, linked.created]).toEqual([emma.id, false]);
    const google = await signInWithGoogle(googleToken(claims(sofia.email)), { clientId: "client" });
    expect(google.ok && google.customer.id).toBe(sofia.id);
    const created = await signInWithGoogle(googleToken(claims("noah@example.com")), {
      clientId: "client",
    });
    expect(
      created.ok && [created.customer.authProvider, created.customer.name, created.created]
    ).toEqual(["google", "Noah Smith", true]);
    const wrongAudience = await signInWithGoogle(
      googleToken(claims("x@example.com", { aud: "other" })),
      {
        clientId: "client",
      }
    );
    expect(wrongAudience).toEqual({ ok: false, error: "auth.googleInvalid" });
  });
});

describe("one-time codes", () => {
  it("sends a code, limits resends, signs in and creates passwordless accounts", async () => {
    const { emma } = await seed();
    const now = Date.now();
    const sent = await requestCode(emma.email, "signin", now);
    expect(sent.ok && sent.code).toMatch(/^\d{6}$/);
    const again = await requestCode(emma.email, "signin", now + 1000);
    expect(again).toEqual({
      ok: false,
      error: "auth.error.resendWait",
      retryAfterMs: CODE_RESEND_MS - 1000,
    });
    expect((await requestCode("not-an-email", "signin")).ok).toBe(false);
    const code = sent.ok ? sent.code! : "";
    const wrong = await signInWithCode(
      { email: emma.email, code: "000000" === code ? "111111" : "000000" },
      now
    );
    expect(wrong).toEqual({ ok: false, error: "auth.error.codeInvalid" });
    const signedIn = await signInWithCode({ email: emma.email, code }, now);
    expect(signedIn.ok && signedIn.customer.id).toBe(emma.id);
    expect(verifyCode(emma.email, code, "signin", now)).toEqual({
      ok: false,
      error: "auth.error.codeInvalid",
    });

    const fresh = await requestCode("new.person@example.com", "signin", now);
    const created = await signInWithCode(
      { email: "new.person@example.com", code: fresh.ok ? fresh.code! : "" },
      now
    );
    expect(
      created.ok && [created.created, created.customer.authProvider, created.customer.name]
    ).toEqual([true, "otp", "New Person"]);
  });

  it("expires codes and drops them after too many wrong tries", async () => {
    await seed();
    const now = Date.now();
    await requestCode("emma@example.com", "signin", now);
    expect(verifyCode("emma@example.com", "x", "signin", now + CODE_TTL_MS + 1)).toEqual({
      ok: false,
      error: "auth.error.codeExpired",
    });
    await requestCode("emma@example.com", "signin", now + CODE_TTL_MS + 2);
    for (let attempt = 1; attempt < MAX_CODE_ATTEMPTS; attempt += 1)
      verifyCode("emma@example.com", "bad", "signin", now + CODE_TTL_MS + 3);
    expect(verifyCode("emma@example.com", "bad", "signin", now + CODE_TTL_MS + 3)).toEqual({
      ok: false,
      error: "auth.error.codeAttempts",
    });
    expect(useCodeStore.getState().codes).toEqual({});
  });
});

describe("registration and account security", () => {
  it("validates and registers accounts with a referral", async () => {
    const { emma } = await seed();
    const now = new Date(2026, 11, 17);
    expect(
      validateRegistration(
        {
          name: "",
          email: emma.email,
          password: "short",
          birthDate: "2030-01-01",
          referralCode: "NOPE",
          phone: "12",
        },
        useCustomersStore.getState().customers,
        now
      )
    ).toEqual({
      name: "validation.required",
      email: "validation.emailTaken",
      password: "validation.passwordLength",
      birthDate: "auth.error.birthDate",
      referralCode: "auth.error.referralUnknown",
      phone: "validation.phone",
    });
    expect(birthDateError("17/12/1990")).toBe("validation.date");
    expect(birthDateError("")).toBeNull();
    const result = await register(
      {
        name: "Liam Chen",
        email: "liam@example.com",
        password: "Secret123",
        marketing: true,
        birthDate: "1995-05-01",
        referralCode: " emma-7f3k ",
      },
      { now }
    );
    expect(result.ok && result.customer).toMatchObject({
      email: "liam@example.com",
      referredBy: "EMMA-7F3K",
      marketing: { email: true, sms: false, push: false },
      birthDate: "1995-05-01",
    });
    expect(result.ok && result.referrer?.id).toBe(emma.id);
    expect(getCurrentCustomer()?.email).toBe("liam@example.com");
    const invalid = await register({ name: "X", email: "bad", password: "Secret123" });
    expect(invalid.ok).toBe(false);
  });

  it("resets, changes passwords and updates the profile", async () => {
    const { emma, sofia } = await seed();
    const now = Date.now();
    const unknown = await requestCode("nobody@example.com", "reset", now);
    expect(unknown.ok && unknown.code).toBeNull();
    const sent = await requestCode(emma.email, "reset", now);
    const code = sent.ok ? sent.code! : "";
    expect(await resetPassword({ email: emma.email, code, password: "short" }, now)).toEqual({
      ok: false,
      error: "validation.passwordLength",
    });
    expect(await resetPassword({ email: emma.email, code, password: "NewPass123" }, now)).toEqual({
      ok: true,
    });
    expect((await signInWithPassword({ email: emma.email, password: "NewPass123" })).ok).toBe(true);

    expect(await changePassword(emma.id, { current: "wrong", next: "Other1234" })).toEqual({
      ok: false,
      field: "current",
      error: "auth.error.wrongPassword",
    });
    expect(await changePassword(emma.id, { current: "NewPass123", next: "NewPass123" })).toEqual({
      ok: false,
      field: "next",
      error: "validation.passwordSame",
    });
    expect(await changePassword(emma.id, { current: "NewPass123", next: "weak" })).toMatchObject({
      field: "next",
    });
    expect(await changePassword(sofia.id, { current: "", next: "Sofia1234" })).toEqual({
      ok: true,
    });
    expect((await changePassword("missing", { current: "", next: "Sofia1234" })).ok).toBe(false);

    expect(
      await updateProfile(emma.id, {
        name: "Emma W.",
        email: sofia.email,
        phone: "1",
        birthDate: "",
      })
    ).toEqual({ ok: false, errors: { email: "validation.emailTaken", phone: "validation.phone" } });
    expect(
      await updateProfile(emma.id, {
        name: "Emma W.",
        email: "EMMA.W@example.com",
        phone: "+1 512 555 0100",
        birthDate: "1992-04-18",
      })
    ).toEqual({ ok: true });
    const updated = useCustomersStore.getState().customers.find((item) => item.id === emma.id)!;
    expect([updated.name, updated.email, updated.birthDate]).toEqual([
      "Emma W.",
      "emma.w@example.com",
      "1992-04-18",
    ]);
    expect(await signOutOtherDevices()).toEqual({ ok: true });
    expect(nameFromEmail("emma_wilson+shop@example.com")).toBe("Emma Wilson Shop");
  });
});
