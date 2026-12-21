import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { addAddress, removeAddress, setDefaultAddress, updateAddress } from "./addresses";
import {
  changePassword,
  login,
  logout,
  requestPasswordReset,
  startSessionWatch,
  updateProfile,
} from "./auth";
import {
  createUser,
  resetUserPassword,
  setUserActive,
  updateCompanySettings,
  updateUserByAdmin,
} from "./admin";
import { EMPTY_ADDRESS, hashPassword } from "@nb/commerce/account";
import { useCurrentCompany, useCurrentUser, usePermissions } from "../model/hooks";
import { migrateAccounts, useAccountsStore, useSessionStore } from "../model/store";
import type { Company, User } from "../model/types";
import { newUserRecord } from "./auth";

const company: Company = {
  id: "acme",
  name: "Acme",
  taxId: "",
  paymentTerms: "NET30",
  creditLimit: 1000,
  poRequired: false,
  taxExempt: false,
  accountManager: { name: "", email: "", phone: "" },
  createdAt: "",
};

async function seed() {
  const admin = newUserRecord({
    id: "admin",
    name: "Ada Admin",
    email: "ada@acme.test",
    companyId: "acme",
    role: "admin",
    passwordHash: await hashPassword("secret123"),
  });
  const buyer = newUserRecord({
    id: "buyer",
    name: "Bea",
    email: "bea@acme.test",
    companyId: "acme",
    passwordHash: await hashPassword("buyer1234"),
  });
  const operator = newUserRecord({
    id: "op",
    name: "Op",
    email: "op@store.test",
    companyId: "store",
    role: "admin",
    isSuperAdmin: true,
  });
  useAccountsStore.setState({ users: [admin, buyer, operator], companies: [company] });
  return { admin, buyer, operator };
}

const current = () => useAccountsStore.getState().users;
const byId = (id: string) => current().find((item) => item.id === id) as User;

describe("auth API", () => {
  it("signs in with the right password only, and not deactivated accounts", async () => {
    const { buyer } = await seed();
    expect(await login({ email: "bea@acme.test", password: "wrong1234" })).toEqual({
      ok: false,
      error: "auth.invalidCredentials",
    });
    expect(await login({ email: "nobody@acme.test", password: "x" })).toEqual({
      ok: false,
      error: "auth.invalidCredentials",
    });
    const result = await login({
      email: " BEA@acme.test ",
      password: "buyer1234",
      remember: false,
    });
    expect(result.ok).toBe(true);
    expect(useSessionStore.getState().session?.userId).toBe(buyer.id);
    expect(byId("buyer").lastLoginAt).toBeTruthy();

    useAccountsStore.getState().updateUser("buyer", (item) => ({ ...item, isActive: false }));
    expect(await login({ email: "bea@acme.test", password: "buyer1234" })).toEqual({
      ok: false,
      error: "auth.deactivated",
    });
    logout();
    expect(useSessionStore.getState().session).toBeNull();
  });

  it("exposes the live user, company and permissions to components", async () => {
    await seed();
    await login({ email: "ada@acme.test", password: "secret123" });
    const { result } = renderHook(() => ({
      user: useCurrentUser(),
      company: useCurrentCompany(),
      permissions: usePermissions(),
    }));
    expect(result.current.user?.id).toBe("admin");
    expect(result.current.company?.name).toBe("Acme");
    expect(result.current.permissions.can("manageCompanyUsers")).toBe(true);
    act(() =>
      useAccountsStore.getState().updateUser("admin", (item) => ({ ...item, isActive: false }))
    );
    expect(result.current.user).toBeNull();
  });

  it("asks accounts without a password to reset it instead of reporting a wrong password", async () => {
    await seed();
    // The operator account has no password (like former Google sign-ins).
    expect(await login({ email: "op@store.test", password: "anything1" })).toEqual({
      ok: false,
      error: "auth.passwordNotSet",
    });
    useAccountsStore.getState().updateUser("op", (item) => ({ ...item, isActive: false }));
    expect(await login({ email: "op@store.test", password: "anything1" })).toEqual({
      ok: false,
      error: "auth.deactivated",
    });
    expect(useSessionStore.getState().session).toBeNull();
  });

  it("drops the retired Google provider from stored accounts", () => {
    const stored = {
      users: [
        { id: "g", passwordHash: null, authProvider: "google" },
        { id: "p", passwordHash: "salt:hash", authProvider: "password" },
      ],
      companies: [company],
    };
    const migrated = migrateAccounts(stored, 1);
    expect(migrated.users).toEqual([
      { id: "g", passwordHash: null },
      { id: "p", passwordHash: "salt:hash" },
    ]);
    expect(migrated.companies).toEqual([company]);
    expect(migrateAccounts(undefined, 1)).toEqual({ users: [] });
    expect(migrateAccounts(stored, 2)).toBe(stored);
  });

  it("changes passwords with the current one and rejects weak or mismatched ones", async () => {
    await seed();
    expect(
      await changePassword("buyer", {
        currentPassword: "nope",
        newPassword: "short",
        confirmPassword: "other",
      })
    ).toEqual({
      ok: false,
      fieldErrors: {
        currentPassword: "auth.wrongPassword",
        newPassword: "validation.passwordLength",
        confirmPassword: "validation.passwordMatch",
      },
    });
    expect(
      await changePassword("buyer", {
        currentPassword: "buyer1234",
        newPassword: "fresh5678",
        confirmPassword: "fresh5678",
      })
    ).toEqual({ ok: true });
    expect((await login({ email: "bea@acme.test", password: "fresh5678" })).ok).toBe(true);
    // Accounts without a password (legacy imports, former Google sign-ins) set a first one
    // without entering a current password.
    expect(
      await changePassword("op", {
        currentPassword: "",
        newPassword: "first1234",
        confirmPassword: "first1234",
      })
    ).toEqual({ ok: true });
    expect((await login({ email: "op@store.test", password: "first1234" })).ok).toBe(true);
  });

  it("never reveals whether an e-mail has an account, and validates profile edits", async () => {
    await seed();
    expect(await requestPasswordReset("nobody@acme.test")).toEqual({ ok: true });
    expect(await requestPasswordReset("bad")).toEqual({ ok: false, error: "validation.email" });
    expect(updateProfile("buyer", { name: " " })).toEqual({
      ok: false,
      fieldErrors: { name: "validation.required" },
    });
    expect(updateProfile("buyer", { name: " Bea B ", jobTitle: "Buyer" })).toEqual({ ok: true });
    expect(byId("buyer")).toMatchObject({ name: "Bea B", jobTitle: "Buyer" });
  });

  it("clears an expired session", async () => {
    await seed();
    useSessionStore.getState().setSession({ userId: "buyer", expiresAt: Date.now() - 1 });
    const stop = startSessionWatch();
    expect(useSessionStore.getState().session).toBeNull();
    stop();
  });
});

describe("admin API", () => {
  it("creates users with a temporary password within the admin's company and allowed roles", async () => {
    const { admin } = await seed();
    const denied = await createUser(admin, {
      name: "Ann",
      email: "ann@acme.test",
      role: "admin",
      jobTitle: "",
      orderLimit: null,
    });
    expect(denied).toEqual({ ok: false, fieldErrors: { role: "admin.users.roleNotAllowed" } });
    const created = await createUser(admin, {
      name: "Ann",
      email: "ann@acme.test",
      role: "buyer",
      jobTitle: " Clerk ",
      orderLimit: 500,
      companyId: "other",
    });
    if (!created.ok) throw new Error("create failed");
    expect(created.user).toMatchObject({
      companyId: "acme",
      role: "buyer",
      jobTitle: "Clerk",
      orderLimit: 500,
    });
    expect((await login({ email: "ann@acme.test", password: created.temporaryPassword })).ok).toBe(
      true
    );
  });

  it("edits, deactivates and resets only users the actor may manage", async () => {
    const { admin, operator } = await seed();
    expect(updateUserByAdmin(admin, "buyer", { role: "approver", orderLimit: 900 })).toEqual({
      ok: true,
    });
    expect(byId("buyer")).toMatchObject({ role: "approver", orderLimit: 900 });
    expect(updateUserByAdmin(admin, "buyer", { role: "admin" })).toEqual({
      ok: false,
      error: "admin.users.roleNotAllowed",
    });
    expect(updateUserByAdmin(admin, "op", { name: "X" })).toEqual({
      ok: false,
      error: "admin.users.notAllowed",
    });
    expect(setUserActive(admin, "buyer", false)).toEqual({ ok: true });
    expect(byId("buyer").isActive).toBe(false);
    const reset = await resetUserPassword(admin, "buyer");
    expect(reset.ok).toBe(true);
    expect(await resetUserPassword(admin, "admin")).toEqual({
      ok: false,
      error: "admin.users.notAllowed",
    });
    expect(setUserActive(operator, "admin", false)).toEqual({ ok: true });
  });

  it("lets customers edit their profile but only the store set credit terms", async () => {
    const { admin, operator } = await seed();
    updateCompanySettings(admin, "acme", {
      name: "Acme Ltd",
      creditLimit: 999999,
      paymentTerms: "NET60",
    });
    expect(useAccountsStore.getState().companies[0]).toMatchObject({
      name: "Acme Ltd",
      creditLimit: 1000,
      paymentTerms: "NET30",
    });
    updateCompanySettings(operator, "acme", { creditLimit: 5000, paymentTerms: "NET60" });
    expect(useAccountsStore.getState().companies[0]).toMatchObject({
      creditLimit: 5000,
      paymentTerms: "NET60",
    });
    expect(updateCompanySettings(admin, "other", { name: "X" })).toEqual({
      ok: false,
      error: "admin.users.notAllowed",
    });
  });
});

describe("address book", () => {
  it("adds, edits, picks defaults and falls back when the default is removed", async () => {
    await seed();
    const first = addAddress("buyer", {
      ...EMPTY_ADDRESS,
      name: "Dock 1",
      line1: "1 St",
      city: "A",
      postalCode: "1",
    });
    const second = addAddress("buyer", {
      ...EMPTY_ADDRESS,
      name: "Dock 2",
      line1: "2 St",
      city: "B",
      postalCode: "2",
    });
    expect(byId("buyer")).toMatchObject({
      defaultShippingId: first.id,
      defaultBillingId: first.id,
    });
    setDefaultAddress("buyer", "shipping", second.id);
    updateAddress("buyer", second.id, {
      ...EMPTY_ADDRESS,
      name: "Dock 2b",
      line1: "2 St",
      city: "B",
      postalCode: "2",
    });
    expect(byId("buyer").addresses[1]?.name).toBe("Dock 2b");
    removeAddress("buyer", first.id);
    expect(byId("buyer")).toMatchObject({
      defaultShippingId: second.id,
      defaultBillingId: second.id,
    });
  });
});
