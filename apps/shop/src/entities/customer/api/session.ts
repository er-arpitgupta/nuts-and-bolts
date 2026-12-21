import { SESSION_TTL_MS, SHORT_SESSION_TTL_MS } from "../model/customer";
import { useCustomersStore, useSessionStore } from "../model/store";
import type { Customer } from "../model/types";

/** Signs a customer in on this device (`remember` = 30 days, otherwise 12 hours). */
export function startSession(customer: Customer, remember = true, now = Date.now()): void {
  useSessionStore.getState().setSession({
    customerId: customer.id,
    expiresAt: now + (remember ? SESSION_TTL_MS : SHORT_SESSION_TTL_MS),
  });
  useCustomersStore
    .getState()
    .update(customer.id, (current) => ({ ...current, lastLoginAt: new Date(now).toISOString() }));
}

export function logout(): void {
  useSessionStore.getState().setSession(null);
}

/** Ends an expired session (checked on start-up and when the tab becomes visible again). */
export function startSessionWatch(): () => void {
  const check = () => {
    const session = useSessionStore.getState().session;
    if (session && session.expiresAt <= Date.now()) logout();
  };
  check();
  const onVisible = () => document.visibilityState === "visible" && check();
  document.addEventListener("visibilitychange", onVisible);
  return () => document.removeEventListener("visibilitychange", onVisible);
}
