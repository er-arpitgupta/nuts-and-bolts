import { useCallback, useEffect, useState } from "react";
import { STORAGE_PREFIX } from "@nb/platform/lib/persisted-store";
import { useGuestStore, type Customer } from "@/entities/customer";
import type { SavedCard } from "@/entities/payment-method";
import { initialDraft, restoreDraft, type CheckoutDraft } from "./draft";

const storageKey = (customerId: string | null) =>
  `${STORAGE_PREFIX}checkout:${customerId ?? "guest"}`;

function readDraft(customer: Customer | null, savedCards: readonly SavedCard[]): CheckoutDraft {
  const fallback = initialDraft(customer, {
    guestEmail: useGuestStore.getState().email,
    savedCards,
  });
  try {
    return restoreDraft(
      JSON.parse(window.sessionStorage.getItem(storageKey(customer?.id ?? null)) ?? "null"),
      fallback
    );
  } catch {
    return fallback;
  }
}

/**
 * The checkout form, kept in sessionStorage so a refresh or a detour to the cart keeps what the
 * customer entered. Card details, security codes and passwords are never part of it.
 */
export function useCheckoutDraft(customer: Customer | null, savedCards: readonly SavedCard[]) {
  const customerId = customer?.id ?? null;
  const [draft, setDraft] = useState<CheckoutDraft>(() => readDraft(customer, savedCards));

  useEffect(() => {
    try {
      window.sessionStorage.setItem(storageKey(customerId), JSON.stringify(draft));
    } catch {
      /* storage unavailable: the draft simply isn't kept */
    }
  }, [draft, customerId]);

  const update = useCallback(
    (patch: Partial<CheckoutDraft>) => setDraft((current) => ({ ...current, ...patch })),
    []
  );

  const discard = useCallback(() => {
    try {
      window.sessionStorage.removeItem(storageKey(customerId));
    } catch {
      /* ignore */
    }
  }, [customerId]);

  return { draft, update, discard };
}
