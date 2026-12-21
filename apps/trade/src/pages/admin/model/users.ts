import type { MessageKey } from "@nb/platform/i18n";
import { canManageUser, type Role, type User } from "@/entities/user";

export const ROLE_FILTERS = ["", "buyer", "approver", "admin", "superAdmin"] as const;
export const STATUS_FILTERS = ["", "active", "inactive"] as const;
type RoleFilter = (typeof ROLE_FILTERS)[number];

/** Role as shown in the UI (the store operator is an admin with the super-admin flag). */
export const displayRole = (user: Pick<User, "role" | "isSuperAdmin">): Exclude<RoleFilter, ""> =>
  user.isSuperAdmin ? "superAdmin" : user.role;

const ROLE_RANK: Record<Exclude<RoleFilter, "">, number> = {
  buyer: 0,
  approver: 1,
  admin: 2,
  superAdmin: 3,
};
export const compareRoles = (a: User, b: User) =>
  ROLE_RANK[displayRole(a)] - ROLE_RANK[displayRole(b)];

/** Spending limits: null = no limit; Infinity sorts "no limit" last when ascending. */
export const compareLimits = (a: User, b: User) =>
  (a.orderLimit ?? Infinity) - (b.orderLimit ?? Infinity);

/**
 * Parses the spending-limit field: whole or decimal USD amount ≥ 0 (commas and spaces allowed),
 * or null when "no limit" is chosen.
 */
export function parseSpendingLimit(
  raw: string,
  noLimit: boolean
): { value: number | null } | { error: MessageKey } {
  if (noLimit) return { value: null };
  const text = raw.replace(/[\s,]/g, "");
  if (!text) return { error: "validation.required" };
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return { error: "validation.number" };
  // Exponent notation avoids binary rounding errors (2500.555 → 2500.56).
  const cents = Math.round(Number(`${value}e2`));
  return { value: Number.isFinite(cents) ? cents / 100 : Math.round(value * 100) / 100 };
}

/** Splits selected users into those the actor may change (and that need the change) and the rest. */
export function partitionForStatus(actor: User | null, users: readonly User[], active: boolean) {
  const changeable = users.filter((user) => canManageUser(actor, user) && user.isActive !== active);
  const skipped = users.filter((user) => !canManageUser(actor, user));
  return { changeable, skipped };
}

export const GRANTABLE_ORDER: Role[] = ["buyer", "approver", "admin"];
