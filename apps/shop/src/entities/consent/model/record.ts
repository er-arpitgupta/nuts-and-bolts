import type { ConsentChoices } from "./store";

/** Version of the cookie policy the visitor agreed to (kept with each decision). */
export const CONSENT_POLICY_VERSION = "2026-12-01";
export const MAX_CONSENT_RECORDS = 200;

export type ConsentMethod = "accept_all" | "reject_all" | "custom";

/** Proof of a consent decision (GDPR art. 7): when, how and what was chosen; no personal data. */
export interface ConsentRecord {
  id: string;
  at: string;
  method: ConsentMethod;
  choices: ConsentChoices;
  policyVersion: string;
  /** Demo data written by the seed (shown as such in the back office). */
  synthetic?: boolean;
}

interface ConsentRates {
  total: number;
  /** Share (0–1) of decisions per method. */
  methods: Record<ConsentMethod, number>;
  /** Share (0–1) of decisions that allowed each optional category. */
  categories: Record<keyof ConsentChoices, number>;
}

/** Opt-in rates of a set of decisions (all zero when there are none). */
export function consentRates(records: readonly ConsentRecord[]): ConsentRates {
  const total = records.length;
  const share = (count: number) => (total ? count / total : 0);
  const count = (test: (record: ConsentRecord) => boolean) => share(records.filter(test).length);
  return {
    total,
    methods: {
      accept_all: count((record) => record.method === "accept_all"),
      reject_all: count((record) => record.method === "reject_all"),
      custom: count((record) => record.method === "custom"),
    },
    categories: {
      analytics: count((record) => record.choices.analytics),
      marketing: count((record) => record.choices.marketing),
      personalization: count((record) => record.choices.personalization),
    },
  };
}
