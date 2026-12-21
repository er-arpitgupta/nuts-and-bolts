import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { hasConsent } from "@/entities/consent";

/** How long a partner or friend gets credit for a visit (days). */
const ATTRIBUTION_WINDOW_DAYS = 30;
const DAY = 86_400_000;

interface Attribution {
  kind: "affiliate" | "referral";
  /** Affiliate promotion code or the friend's referral code. */
  code: string;
  /** Affiliate partner name (affiliates only). */
  partner: string | null;
  at: string;
}

interface AttributionState {
  current: Attribution | null;
  set(attribution: Attribution | null): void;
}

/**
 * Which affiliate partner or friend sent this visitor (last click wins). Remembered only with
 * marketing consent, for ATTRIBUTION_WINDOW_DAYS.
 */
const useAttributionStore = createPersistedStore<AttributionState>(
  { name: "attribution", partialize: ({ current }) => ({ current }) },
  (set) => ({
    current: null,
    set: (current) => set({ current }),
  })
);

/** Remembers the source of the visit; returns false when the visitor declined marketing. */
export function rememberAttribution(
  attribution: Omit<Attribution, "at">,
  now: Date = new Date()
): boolean {
  if (!hasConsent("marketing")) return false;
  useAttributionStore.getState().set({ ...attribution, at: now.toISOString() });
  return true;
}

/** The attribution still inside its window (e.g. to credit a partner at checkout), or null. */
export function currentAttribution(now: number = Date.now()): Attribution | null {
  const current = useAttributionStore.getState().current;
  if (!current) return null;
  return now - Date.parse(current.at) <= ATTRIBUTION_WINDOW_DAYS * DAY ? current : null;
}

export const clearAttribution = () => useAttributionStore.getState().set(null);
