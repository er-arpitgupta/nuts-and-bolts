import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import type { Company, Session, User } from "./types";

interface AccountsState {
  users: User[];
  companies: Company[];
  /** Replaces one user (matched by id) with `updater(user)`. */
  updateUser(userId: string, updater: (user: User) => User): void;
  addUser(user: User): void;
  updateCompany(companyId: string, updater: (company: Company) => Company): void;
  addCompany(company: Company): void;
}

type StoredUser = User & { authProvider?: string };

/**
 * Version 1 stored `authProvider: "password" | "google"`. Trade has no Google sign-in any more:
 * the field is dropped and former Google-only accounts keep `passwordHash: null`, so they have to
 * set a password through a reset before they can sign in.
 */
export function migrateAccounts(persisted: unknown, version: number): Partial<AccountsState> {
  const state = (persisted ?? {}) as Partial<{ users: StoredUser[]; companies: Company[] }>;
  if (version >= 2) return state;
  return {
    ...state,
    users: (state.users ?? []).map(({ authProvider, ...user }) => ({
      ...user,
      passwordHash: authProvider === "google" ? null : user.passwordHash,
    })),
  };
}

/** Users and companies: the mock backend's account tables. */
export const useAccountsStore = createPersistedStore<AccountsState>(
  {
    name: "accounts",
    version: 2,
    partialize: ({ users, companies }) => ({ users, companies }),
    migrate: migrateAccounts,
  },
  (set) => ({
    users: [],
    companies: [],
    updateUser: (userId, updater) =>
      set((state) => ({
        users: state.users.map((user) => (user.id === userId ? updater(user) : user)),
      })),
    addUser: (user) => set((state) => ({ users: [...state.users, user] })),
    updateCompany: (companyId, updater) =>
      set((state) => ({
        companies: state.companies.map((company) =>
          company.id === companyId ? updater(company) : company
        ),
      })),
    addCompany: (company) => set((state) => ({ companies: [...state.companies, company] })),
  })
);

interface SessionState {
  session: Session | null;
  setSession(session: Session | null): void;
}

export const useSessionStore = createPersistedStore<SessionState>(
  { name: "session", partialize: ({ session }) => ({ session }) },
  (set) => ({
    session: null,
    setSession: (session) => set({ session }),
  })
);
