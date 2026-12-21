import { normalizeEmail } from "@nb/commerce/account";
import type { Permission, Role, User } from "./types";

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SHORT_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export const findUserByEmail = (users: readonly User[], email: unknown) => {
  const target = normalizeEmail(email);
  return users.find((user) => user.email === target) ?? null;
};

/** Permissions by role. The super admin (store operator) can do everything. */
const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  buyer: ["placeOrders"],
  approver: ["placeOrders", "approveOrders", "viewCompanyOrders"],
  admin: [
    "placeOrders",
    "approveOrders",
    "viewCompanyOrders",
    "manageCompanyUsers",
    "manageCompany",
  ],
};

export function can(user: User | null | undefined, permission: Permission): boolean {
  if (!user || !user.isActive) return false;
  if (user.isSuperAdmin) return true;
  return ROLE_PERMISSIONS[user.role].includes(permission);
}

/**
 * Who may edit whom: never yourself or a super admin; company admins manage buyers and approvers
 * of their own company; only the super admin manages admins.
 */
export function canManageUser(actor: User | null, target: User | null): boolean {
  if (!actor || !target || actor.id === target.id || target.isSuperAdmin) return false;
  if (actor.isSuperAdmin) return true;
  return (
    can(actor, "manageCompanyUsers") &&
    actor.companyId === target.companyId &&
    target.role !== "admin"
  );
}

export const canGrantRole = (actor: User | null, role: Role) =>
  Boolean(actor?.isSuperAdmin) || (can(actor, "manageCompanyUsers") && role !== "admin");

/** Users an actor can see in user management. */
export const visibleUsers = (users: readonly User[], actor: User | null) =>
  !actor
    ? []
    : actor.isSuperAdmin
      ? users.filter((user) => user.id !== actor.id)
      : users.filter((user) => user.companyId === actor.companyId && user.id !== actor.id);

/** Random temporary password that satisfies the policy (12 chars, letters and digits). */
export function generateTemporaryPassword(
  random: (max: number) => number = (max) => crypto.getRandomValues(new Uint32Array(1))[0]! % max
): string {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";
  const digits = "23456789";
  const pool = letters + digits;
  const chars = [letters[random(letters.length)]!, digits[random(digits.length)]!];
  while (chars.length < 12) chars.push(pool[random(pool.length)]!);
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swap = random(index + 1);
    [chars[index], chars[swap]] = [chars[swap]!, chars[index]!];
  }
  return chars.join("");
}
