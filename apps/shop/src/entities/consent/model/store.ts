import { createPersistedStore } from "@nb/platform/lib/persisted-store";

/** Cookie / tracking consent categories beyond the strictly necessary ones. */
export interface ConsentChoices {
  analytics: boolean;
  marketing: boolean;
  personalization: boolean;
}

interface ConsentState extends ConsentChoices {
  /** When the visitor last chose (null = not yet: show the banner). */
  decidedAt: string | null;
  save(choices: ConsentChoices): void;
  acceptAll(): void;
  rejectAll(): void;
  /** Re-opens the banner (footer "Cookie settings"). */
  reset(): void;
}

const NONE: ConsentChoices = { analytics: false, marketing: false, personalization: false };

/** The visitor's consent (GDPR / ePrivacy). Nothing optional runs before a choice is made. */
export const useConsentStore = createPersistedStore<ConsentState>(
  {
    name: "consent",
    partialize: ({ analytics, marketing, personalization, decidedAt }) => ({
      analytics,
      marketing,
      personalization,
      decidedAt,
    }),
  },
  (set) => ({
    ...NONE,
    decidedAt: null,
    save: (choices) => set({ ...choices, decidedAt: new Date().toISOString() }),
    acceptAll: () =>
      set({
        analytics: true,
        marketing: true,
        personalization: true,
        decidedAt: new Date().toISOString(),
      }),
    rejectAll: () => set({ ...NONE, decidedAt: new Date().toISOString() }),
    reset: () => set({ decidedAt: null }),
  })
);

export const hasConsent = (category: keyof ConsentChoices) => useConsentStore.getState()[category];
