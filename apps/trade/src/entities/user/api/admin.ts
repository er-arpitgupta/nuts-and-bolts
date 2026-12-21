import type { MessageKey } from "@nb/platform/i18n";
import { simulateLatency } from "@nb/platform/lib/async";
import { hashPassword, isValidEmail, validateName } from "@nb/commerce/account";
import {
  canGrantRole,
  canManageUser,
  findUserByEmail,
  generateTemporaryPassword,
} from "../model/rules";
import { useAccountsStore } from "../model/store";
import type { Company, Role, User } from "../model/types";
import { newUserRecord, type FieldErrors } from "./auth";

/** User and company administration (company admins and the super admin). */

interface UserInput {
  name: string;
  email: string;
  role: Role;
  jobTitle: string;
  orderLimit: number | null;
  companyId?: string;
}

export async function createUser(
  actor: User,
  input: UserInput
): Promise<
  { ok: true; user: User; temporaryPassword: string } | { ok: false; fieldErrors: FieldErrors }
> {
  const fieldErrors: FieldErrors = {};
  const nameError = validateName(input.name);
  if (nameError) fieldErrors.name = nameError;
  if (!isValidEmail(input.email)) fieldErrors.email = "validation.email";
  else if (findUserByEmail(useAccountsStore.getState().users, input.email))
    fieldErrors.email = "validation.emailTaken";
  if (!canGrantRole(actor, input.role)) fieldErrors.role = "admin.users.roleNotAllowed";
  if (input.orderLimit !== null && !(input.orderLimit >= 0))
    fieldErrors.orderLimit = "validation.number";
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

  await simulateLatency();
  const temporaryPassword = generateTemporaryPassword();
  const user = newUserRecord({
    name: input.name,
    email: input.email,
    role: input.role,
    jobTitle: input.jobTitle.trim(),
    orderLimit: input.orderLimit,
    companyId: actor.isSuperAdmin && input.companyId ? input.companyId : actor.companyId,
    passwordHash: await hashPassword(temporaryPassword),
  });
  useAccountsStore.getState().addUser(user);
  return { ok: true, user, temporaryPassword };
}

export function updateUserByAdmin(
  actor: User,
  userId: string,
  patch: Partial<Pick<User, "name" | "role" | "jobTitle" | "orderLimit">>
): { ok: boolean; error?: MessageKey } {
  const target = useAccountsStore.getState().users.find((user) => user.id === userId) ?? null;
  if (!canManageUser(actor, target)) return { ok: false, error: "admin.users.notAllowed" };
  if (patch.role && patch.role !== target!.role && !canGrantRole(actor, patch.role))
    return { ok: false, error: "admin.users.roleNotAllowed" };
  useAccountsStore.getState().updateUser(userId, (user) => ({ ...user, ...patch }));
  return { ok: true };
}

export function setUserActive(
  actor: User,
  userId: string,
  isActive: boolean
): { ok: boolean; error?: MessageKey } {
  const target = useAccountsStore.getState().users.find((user) => user.id === userId) ?? null;
  if (!canManageUser(actor, target)) return { ok: false, error: "admin.users.notAllowed" };
  useAccountsStore.getState().updateUser(userId, (user) => ({ ...user, isActive }));
  return { ok: true };
}

export async function resetUserPassword(
  actor: User,
  userId: string
): Promise<{ ok: true; temporaryPassword: string } | { ok: false; error: MessageKey }> {
  const target = useAccountsStore.getState().users.find((user) => user.id === userId) ?? null;
  if (!canManageUser(actor, target)) return { ok: false, error: "admin.users.notAllowed" };
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  useAccountsStore.getState().updateUser(userId, (user) => ({ ...user, passwordHash }));
  return { ok: true, temporaryPassword };
}

export function updateCompanySettings(
  actor: User,
  companyId: string,
  patch: Partial<
    Pick<Company, "name" | "taxId" | "poRequired" | "taxExempt" | "paymentTerms" | "creditLimit">
  >
): { ok: boolean; error?: MessageKey } {
  const sameCompany = actor.companyId === companyId && actor.role === "admin";
  if (!actor.isSuperAdmin && !sameCompany) return { ok: false, error: "admin.users.notAllowed" };
  // Credit terms are set by the store, not by the customer.
  const allowed = actor.isSuperAdmin
    ? patch
    : { name: patch.name, taxId: patch.taxId, poRequired: patch.poRequired };
  const clean = Object.fromEntries(
    Object.entries(allowed).filter(([, value]) => value !== undefined)
  );
  useAccountsStore.getState().updateCompany(companyId, (company) => ({ ...company, ...clean }));
  return { ok: true };
}
