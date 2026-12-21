import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import {
  CONSENT_POLICY_VERSION,
  MAX_CONSENT_RECORDS,
  type ConsentMethod,
  type ConsentRecord,
} from "./record";
import { useConsentStore, type ConsentChoices } from "./store";

interface ConsentLogState {
  records: ConsentRecord[];
  add(record: ConsentRecord): void;
  replaceAll(records: ConsentRecord[]): void;
  clear(): void;
}

/**
 * Consent decisions made on this device, newest last (the back office reports opt-in rates).
 * Import it (and `decideConsent`) from this module rather than the entity's index: they are only
 * needed once a decision is made or reviewed, so they stay out of the start-up bundle.
 */
export const useConsentLogStore = createPersistedStore<ConsentLogState>(
  { name: "consent-log", partialize: ({ records }) => ({ records }) },
  (set) => ({
    records: [],
    add: (record) =>
      set((state) => ({ records: [...state.records, record].slice(-MAX_CONSENT_RECORDS) })),
    replaceAll: (records) => set({ records: records.slice(-MAX_CONSENT_RECORDS) }),
    clear: () => set({ records: [] }),
  })
);

const ALL: ConsentChoices = { analytics: true, marketing: true, personalization: true };
const NONE: ConsentChoices = { analytics: false, marketing: false, personalization: false };

/** Applies the visitor's decision to the consent store and logs it on this device. */
export function decideConsent(
  method: ConsentMethod,
  choices?: ConsentChoices,
  now: Date = new Date()
): ConsentRecord {
  const chosen = method === "accept_all" ? ALL : method === "reject_all" ? NONE : (choices ?? NONE);
  const consent = useConsentStore.getState();
  if (method === "accept_all") consent.acceptAll();
  else if (method === "reject_all") consent.rejectAll();
  else consent.save(chosen);
  const record: ConsentRecord = {
    id: createId("cns"),
    at: now.toISOString(),
    method,
    choices: { ...chosen },
    policyVersion: CONSENT_POLICY_VERSION,
  };
  useConsentLogStore.getState().add(record);
  return record;
}
