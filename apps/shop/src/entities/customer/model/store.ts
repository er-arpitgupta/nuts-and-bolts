import { create } from "zustand";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import type { Customer, CustomerSession } from "./types";

interface CustomersState {
  customers: Customer[];
  replaceAll(customers: Customer[]): void;
  add(customer: Customer): void;
  update(id: string, updater: (customer: Customer) => Customer): void;
  remove(id: string): void;
}

/** The Shop's customer accounts (a stand-in for a customer service; passwords are hashed). */
export const useCustomersStore = createPersistedStore<CustomersState>(
  { name: "customers", partialize: ({ customers }) => ({ customers }) },
  (set) => ({
    customers: [],
    replaceAll: (customers) => set({ customers }),
    add: (customer) => set((state) => ({ customers: [...state.customers, customer] })),
    update: (id, updater) =>
      set((state) => ({
        customers: state.customers.map((customer) =>
          customer.id === id ? updater(customer) : customer
        ),
      })),
    remove: (id) =>
      set((state) => ({ customers: state.customers.filter((customer) => customer.id !== id) })),
  })
);

interface SessionState {
  session: CustomerSession | null;
  setSession(session: CustomerSession | null): void;
}

/** The signed-in customer (null = guest). */
export const useSessionStore = createPersistedStore<SessionState>(
  { name: "session", partialize: ({ session }) => ({ session }) },
  (set) => ({
    session: null,
    setSession: (session) => set({ session }),
  })
);

interface GuestState {
  /** E-mail a guest used at checkout (pre-fills the next checkout and order lookup). */
  email: string;
  setEmail(email: string): void;
}

/** In-memory guest details for this visit. */
export const useGuestStore = create<GuestState>((set) => ({
  email: "",
  setEmail: (email) => set({ email }),
}));
