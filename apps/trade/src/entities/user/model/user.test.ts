import { describe, expect, it } from "vitest";
import { newUserRecord } from "../api/auth";
import {
  EMPTY_ADDRESS,
  formatAddress,
  hashPassword,
  initials,
  isValidEmail,
  isValidPhone,
  passwordStrength,
  validateAddress,
  validateName,
  validatePassword,
  verifyPassword,
} from "@nb/commerce/account";
import {
  can,
  canGrantRole,
  canManageUser,
  findUserByEmail,
  generateTemporaryPassword,
  visibleUsers,
} from "./rules";

const user = (fields: Parameters<typeof newUserRecord>[0]) => newUserRecord(fields);
const superAdmin = user({
  name: "Op",
  email: "op@store.test",
  companyId: "store",
  role: "admin",
  isSuperAdmin: true,
});
const acmeAdmin = user({ name: "Ada", email: "ada@acme.test", companyId: "acme", role: "admin" });
const acmeApprover = user({
  name: "Al",
  email: "al@acme.test",
  companyId: "acme",
  role: "approver",
});
const acmeBuyer = user({
  name: "Bea Buyer",
  email: "bea@acme.test",
  companyId: "acme",
  role: "buyer",
});
const otherBuyer = user({ name: "Oz", email: "oz@other.test", companyId: "other", role: "buyer" });

describe("validation", () => {
  it("checks e-mails, names, phones and the password policy", () => {
    expect(isValidEmail(" Neha@Example.COM ")).toBe(true);
    expect(isValidEmail("neha@example")).toBe(false);
    expect(validateName("  ")).toBe("validation.required");
    expect(validateName("x".repeat(81))).toBe("validation.tooLong");
    expect(validateName("Neha")).toBeNull();
    expect(isValidPhone("")).toBe(true);
    expect(isValidPhone("+1 (212) 555-0181")).toBe(true);
    expect(isValidPhone("12345")).toBe(false);
    expect(validatePassword("short1")).toEqual(["validation.passwordLength"]);
    expect(validatePassword("lettersonly")).toEqual(["validation.passwordMix"]);
    expect(validatePassword("letters123")).toEqual([]);
  });

  it("scores password strength from 0 to 4", () => {
    expect(passwordStrength("abc")).toBe(0);
    expect(passwordStrength("abcdefg1")).toBe(1);
    expect(passwordStrength("Abcdefghijk1!")).toBe(4);
  });

  it("validates and formats addresses", () => {
    expect(validateAddress(EMPTY_ADDRESS)).toEqual({
      name: "validation.required",
      line1: "validation.required",
      city: "validation.required",
      postalCode: "validation.required",
    });
    expect(
      validateAddress({
        ...EMPTY_ADDRESS,
        name: "A",
        line1: "1 St",
        city: "X",
        postalCode: "1",
        phone: "12",
      }).phone
    ).toBe("validation.phone");
    expect(
      formatAddress({
        line1: "1 Main St",
        line2: "Suite 4",
        city: "Austin",
        region: "TX",
        postalCode: "73301",
        country: "US",
      })
    ).toBe("1 Main St, Suite 4, Austin, TX 73301, US");
  });

  it("finds users by normalised e-mail and builds initials", () => {
    expect(findUserByEmail([acmeBuyer], " BEA@acme.TEST ")).toBe(acmeBuyer);
    expect(initials("Bea van Buyer")).toBe("BB");
    expect(initials("Cher")).toBe("C");
  });
});

describe("permissions", () => {
  it("grants permissions by role, and nothing to inactive users", () => {
    expect(can(acmeBuyer, "placeOrders")).toBe(true);
    expect(can(acmeBuyer, "approveOrders")).toBe(false);
    expect(can(acmeApprover, "approveOrders")).toBe(true);
    expect(can(acmeAdmin, "manageCompanyUsers")).toBe(true);
    expect(can(acmeAdmin, "manageQuotes")).toBe(false);
    expect(can(superAdmin, "manageQuotes")).toBe(true);
    expect(can({ ...acmeAdmin, isActive: false }, "placeOrders")).toBe(false);
    expect(can(null, "placeOrders")).toBe(false);
  });

  it("limits who can manage whom (SEC-10)", () => {
    expect(canManageUser(acmeAdmin, acmeBuyer)).toBe(true);
    expect(canManageUser(acmeAdmin, otherBuyer)).toBe(false);
    expect(canManageUser(acmeAdmin, acmeAdmin)).toBe(false);
    expect(
      canManageUser(
        acmeAdmin,
        user({ name: "Ad2", email: "ad2@acme.test", companyId: "acme", role: "admin" })
      )
    ).toBe(false);
    expect(canManageUser(acmeAdmin, superAdmin)).toBe(false);
    expect(canManageUser(acmeBuyer, otherBuyer)).toBe(false);
    expect(canManageUser(superAdmin, acmeAdmin)).toBe(true);
    expect(canGrantRole(acmeAdmin, "approver")).toBe(true);
    expect(canGrantRole(acmeAdmin, "admin")).toBe(false);
    expect(canGrantRole(superAdmin, "admin")).toBe(true);
  });

  it("shows company admins only their colleagues and the operator everyone else", () => {
    const users = [superAdmin, acmeAdmin, acmeBuyer, otherBuyer];
    expect(visibleUsers(users, acmeAdmin)).toEqual([acmeBuyer]);
    expect(visibleUsers(users, superAdmin)).toEqual([acmeAdmin, acmeBuyer, otherBuyer]);
    expect(visibleUsers(users, null)).toEqual([]);
  });

  it("generates temporary passwords that satisfy the policy", () => {
    for (let index = 0; index < 20; index += 1) {
      const password = generateTemporaryPassword();
      expect(password).toHaveLength(12);
      expect(validatePassword(password)).toEqual([]);
    }
  });
});

describe("passwords", () => {
  it("hashes with a random salt and verifies in constant time", async () => {
    const first = await hashPassword("pass1234");
    const second = await hashPassword("pass1234");
    expect(first).not.toBe(second);
    expect(first).not.toContain("pass1234");
    expect(await verifyPassword("pass1234", first)).toBe(true);
    expect(await verifyPassword("pass12345", first)).toBe(false);
    expect(await verifyPassword("pass1234", null)).toBe(false);
    expect(await verifyPassword("pass1234", "garbage")).toBe(false);
  });
});
