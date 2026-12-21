import { useEffect } from "react";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { hasConsent } from "@/entities/consent";

/** Commerce events (GA4-style names). Only recorded with analytics consent. */
export type AnalyticsEventName =
  | "page_view"
  | "view_item"
  | "view_item_list"
  | "search"
  | "select_promotion"
  | "add_to_cart"
  | "remove_from_cart"
  | "add_to_wishlist"
  | "begin_checkout"
  | "add_payment_info"
  | "purchase"
  | "refund"
  | "sign_up"
  | "login"
  | "generate_lead"
  | "share"
  | "experiment_exposure";

export type AnalyticsProps = Record<string, string | number | boolean | null>;

export interface AnalyticsEvent {
  name: AnalyticsEventName;
  at: string;
  visitorId: string;
  props: AnalyticsProps;
}

/**
 * A/B tests: each visitor gets a stable variant (hash of the visitor id). Variant labels are shown
 * in the back office only.
 */
export const EXPERIMENTS = {
  "home-hero": ["editorial", "deals"],
  "pdp-buy-box": ["standard", "sticky"],
  "cart-upsell": ["off", "on"],
} as const satisfies Record<string, readonly string[]>;
export type ExperimentId = keyof typeof EXPERIMENTS;
type Variant<E extends ExperimentId> = (typeof EXPERIMENTS)[E][number];

/** Events kept on the device (newest last); older ones are dropped. */
export const MAX_EVENTS = 500;

interface AnalyticsState {
  visitorId: string;
  events: AnalyticsEvent[];
  /** Experiments this visitor has been exposed to. */
  exposures: Partial<Record<ExperimentId, string>>;
  record(event: AnalyticsEvent): void;
  expose(id: ExperimentId, variant: string): void;
  clear(): void;
}

const newVisitorId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `v-${Math.random().toString(36).slice(2)}`;

/** Local analytics stand-in: an event log the back-office dashboard reads. */
export const useAnalyticsStore = createPersistedStore<AnalyticsState>(
  {
    name: "analytics",
    partialize: ({ visitorId, events, exposures }) => ({ visitorId, events, exposures }),
  },
  (set) => ({
    visitorId: newVisitorId(),
    events: [],
    exposures: {},
    record: (event) => set((state) => ({ events: [...state.events, event].slice(-MAX_EVENTS) })),
    expose: (id, variant) => set((state) => ({ exposures: { ...state.exposures, [id]: variant } })),
    clear: () => set({ events: [], exposures: {} }),
  })
);

/** Records an event when the visitor allowed analytics. Returns whether it was recorded. */
export function track(name: AnalyticsEventName, props: AnalyticsProps = {}): boolean {
  if (!hasConsent("analytics")) return false;
  const { visitorId, record } = useAnalyticsStore.getState();
  record({ name, at: new Date().toISOString(), visitorId, props });
  return true;
}

function bucket(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** The visitor's stable variant of an experiment. */
export function variantFor<E extends ExperimentId>(id: E, visitorId: string): Variant<E> {
  const variants = EXPERIMENTS[id];
  return variants[bucket(`${id}:${visitorId}`) % variants.length] as Variant<E>;
}

/** The visitor's variant; the first exposure is recorded (and tracked with consent). */
export function useExperiment<E extends ExperimentId>(id: E): Variant<E> {
  const visitorId = useAnalyticsStore((state) => state.visitorId);
  const variant = variantFor(id, visitorId);
  const exposed = useAnalyticsStore((state) => state.exposures[id]);
  useEffect(() => {
    if (exposed === variant) return;
    useAnalyticsStore.getState().expose(id, variant);
    track("experiment_exposure", { experiment: id, variant });
  }, [id, variant, exposed]);
  return variant;
}
