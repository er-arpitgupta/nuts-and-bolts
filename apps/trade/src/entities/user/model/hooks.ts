import { useMemo } from "react";
import { useAccountsStore, useSessionStore } from "./store";
import { can } from "./rules";
import type { Company, Permission, User } from "./types";

/**
 * The signed-in user, looked up live in the accounts table, so role changes and deactivation
 * apply immediately. Expired sessions are cleared by `startSessionWatch` (app bootstrap).
 */
export function useCurrentUser(): User | null {
  const userId = useSessionStore((state) => state.session?.userId ?? null);
  const user = useAccountsStore((state) =>
    userId ? (state.users.find((item) => item.id === userId) ?? null) : null
  );
  return user?.isActive ? user : null;
}

export function useCurrentCompany(): Company | null {
  const user = useCurrentUser();
  const companyId = user?.companyId;
  return useAccountsStore((state) =>
    companyId ? (state.companies.find((company) => company.id === companyId) ?? null) : null
  );
}

export function usePermissions() {
  const user = useCurrentUser();
  return useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isSuperAdmin: Boolean(user?.isSuperAdmin),
      can: (permission: Permission) => can(user, permission),
    }),
    [user]
  );
}

export const useUsers = () => useAccountsStore((state) => state.users);
export const useCompanies = () => useAccountsStore((state) => state.companies);

/** Non-hook accessors for API functions. */
export function getCurrentUser(): User | null {
  const userId = useSessionStore.getState().session?.userId;
  const user = useAccountsStore.getState().users.find((item) => item.id === userId);
  return user?.isActive ? user : null;
}

export const getCompany = (companyId: string) =>
  useAccountsStore.getState().companies.find((company) => company.id === companyId) ?? null;

export const getUser = (userId: string) =>
  useAccountsStore.getState().users.find((user) => user.id === userId) ?? null;
