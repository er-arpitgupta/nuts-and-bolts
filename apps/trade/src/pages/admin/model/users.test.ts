import { describe, expect, it } from "vitest";
import { newUserRecord, type User } from "@/entities/user";
import { compareLimits, parseSpendingLimit, partitionForStatus } from "./users";

const user = (id: string, fields: Partial<User> = {}) =>
  newUserRecord({
    ...fields,
    id,
    name: id,
    email: `${id}@example.com`,
    companyId: fields.companyId ?? "co-1",
  });

describe("parseSpendingLimit", () => {
  it("accepts amounts with separators and rounds to cents", () => {
    expect(parseSpendingLimit(" 2,500.555 ", false)).toEqual({ value: 2500.56 });
    expect(parseSpendingLimit("0", false)).toEqual({ value: 0 });
  });

  it("returns null for no limit and errors for empty, negative or non-numeric input", () => {
    expect(parseSpendingLimit("abc", true)).toEqual({ value: null });
    expect(parseSpendingLimit("", false)).toEqual({ error: "validation.required" });
    expect(parseSpendingLimit("-5", false)).toEqual({ error: "validation.number" });
    expect(parseSpendingLimit("12abc", false)).toEqual({ error: "validation.number" });
  });
});

describe("compareLimits", () => {
  it("sorts no limit after every amount", () => {
    const sorted = [
      user("a", { orderLimit: null }),
      user("b", { orderLimit: 500 }),
      user("c", { orderLimit: 100 }),
    ].sort(compareLimits);
    expect(sorted.map((item) => item.id)).toEqual(["c", "b", "a"]);
  });
});

describe("partitionForStatus", () => {
  it("only changes users the company admin manages and that are not already in that state", () => {
    const admin = user("admin", { role: "admin" });
    const buyer = user("buyer");
    const inactive = user("inactive", { isActive: false });
    const otherAdmin = user("other-admin", { role: "admin" });
    const otherCompany = user("other-co", { companyId: "co-2" });
    const { changeable, skipped } = partitionForStatus(
      admin,
      [buyer, inactive, otherAdmin, otherCompany],
      false
    );
    expect(changeable.map((item) => item.id)).toEqual(["buyer"]);
    expect(skipped.map((item) => item.id)).toEqual(["other-admin", "other-co"]);
  });
});
