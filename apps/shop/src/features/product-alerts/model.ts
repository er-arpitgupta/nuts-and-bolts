import { useMemo } from "react";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { convertFromUsd, type CurrencyCode } from "@nb/platform/lib/money";
import { useCurrentCustomer } from "@/entities/customer";
import type { AlertOwner } from "@/entities/alert";

/** The e-mail address a guest last left for an alert on this device (pre-fills the next one). */
export const useGuestAlertEmail = createPersistedStore<{
  email: string;
  setEmail(email: string): void;
}>({ name: "alert-email", partialize: ({ email }) => ({ email }) }, (set) => ({
  email: "",
  setEmail: (email) => set({ email }),
}));

/** Who alerts are for right now: the signed-in customer, or the guest's remembered e-mail. */
export function useAlertOwner(): AlertOwner {
  const customer = useCurrentCustomer();
  const guestEmail = useGuestAlertEmail((state) => state.email);
  const customerId = customer?.id ?? null;
  const email = (customer ? customer.email : guestEmail) || null;
  return useMemo(() => ({ customerId, email }), [customerId, email]);
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** USD → the display currency, for price inputs. */
export const usdToDisplay = (amountUsd: number, currency: CurrencyCode) =>
  round2(convertFromUsd(amountUsd, currency));

/** A typed amount in the display currency → USD (null when it is not a positive number). */
export function displayToUsd(input: string, currency: CurrencyCode): number | null {
  const value = Number(input.trim().replace(",", "."));
  if (!input.trim() || !Number.isFinite(value) || value <= 0) return null;
  return round2(value / convertFromUsd(1, currency));
}
