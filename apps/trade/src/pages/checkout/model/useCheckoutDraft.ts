import { useCallback, useEffect, useMemo, useState } from "react";
import {
  estimateDelivery,
  SHIPPING_METHODS,
  type CartItem,
  type ShippingMethod,
} from "@/entities/cart";
import type { User } from "@/entities/user";
import { initialDraft, restoreDraft, type CheckoutDraft } from "./steps";

const storageKey = (userId: string) => `nb:checkout:${userId}`;

function readDraft(user: User | null): CheckoutDraft {
  const fallback = initialDraft(
    user ?? {
      addresses: [],
      defaultShippingId: null,
      defaultBillingId: null,
      preferredBranchId: null,
    }
  );
  if (!user) return fallback;
  try {
    return restoreDraft(
      JSON.parse(window.sessionStorage.getItem(storageKey(user.id)) ?? "null"),
      fallback
    );
  } catch {
    return fallback;
  }
}

/**
 * The checkout form, kept in sessionStorage so a refresh or a detour to the cart does not lose
 * what the buyer entered (the accepted-terms box is never restored).
 */
export function useCheckoutDraft(user: User | null) {
  const userId = user?.id ?? null;
  const [draft, setDraft] = useState<CheckoutDraft>(() => readDraft(user));

  useEffect(() => {
    if (!userId) return;
    try {
      window.sessionStorage.setItem(storageKey(userId), JSON.stringify(draft));
    } catch {
      /* storage unavailable: the draft simply isn't kept */
    }
  }, [draft, userId]);

  const update = useCallback(
    (patch: Partial<CheckoutDraft>) => setDraft((current) => ({ ...current, ...patch })),
    []
  );

  const discard = useCallback(() => {
    if (!userId) return;
    try {
      window.sessionStorage.removeItem(storageKey(userId));
    } catch {
      /* ignore */
    }
  }, [userId]);

  return { draft, update, discard };
}

/** Estimated delivery (or pickup) date for every shipping method, from today. */
export function useDeliveryEstimates(items: readonly CartItem[]): Record<ShippingMethod, Date> {
  return useMemo(() => {
    const now = new Date();
    return Object.fromEntries(
      SHIPPING_METHODS.map((method) => [method, estimateDelivery(items, method, now)])
    ) as Record<ShippingMethod, Date>;
  }, [items]);
}
