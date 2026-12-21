import { useCustomersStore, useSessionStore } from "./store";
import type { Customer } from "./types";

function liveCustomer(
  customers: readonly Customer[],
  customerId: string | undefined,
  expiresAt = 0
) {
  if (!customerId || expiresAt <= Date.now()) return null;
  return customers.find((customer) => customer.id === customerId) ?? null;
}

/** The signed-in customer, or null for guests (and for expired sessions). */
export function useCurrentCustomer(): Customer | null {
  const session = useSessionStore((state) => state.session);
  const customers = useCustomersStore((state) => state.customers);
  return liveCustomer(customers, session?.customerId, session?.expiresAt);
}

/** Non-reactive read for event handlers and services. */
export function getCurrentCustomer(): Customer | null {
  const session = useSessionStore.getState().session;
  return liveCustomer(
    useCustomersStore.getState().customers,
    session?.customerId,
    session?.expiresAt
  );
}

export const getCustomer = (id: string) =>
  useCustomersStore.getState().customers.find((customer) => customer.id === id) ?? null;

export const useIsOperator = () => Boolean(useCurrentCustomer()?.isOperator);
