import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { isValidEmail, normalizeEmail } from "@nb/commerce/account";

/** Welcome code revealed once the subscription is confirmed (the WELCOME10 promotion). */
export const NEWSLETTER_CODE = "WELCOME10";
/** Version of the consent wording shown next to the sign-up form (kept as proof of consent). */
const NEWSLETTER_CONSENT_VERSION = "2026-12";

type SubscriptionStatus = "pending" | "confirmed";

interface NewsletterSubscription {
  /** Normalised (trimmed, lower-case). */
  email: string;
  status: SubscriptionStatus;
  /** Where the visitor signed up ("footer"…). */
  source: string;
  requestedAt: string;
  confirmedAt: string | null;
  consentVersion: string;
}

type SubscribeResult = "pending" | "already_confirmed" | "invalid";

interface NewsletterState {
  subscriptions: NewsletterSubscription[];
  /** The address last used on this device (the sign-up form shows its state). */
  currentEmail: string | null;
  /**
   * Starts a double opt-in: the subscription stays "pending" until the link in the confirmation
   * e-mail is opened (simulated). Already confirmed addresses are not asked again.
   */
  subscribe(email: string, source?: string, now?: Date): SubscribeResult;
  /** Confirms a pending subscription (the link in the e-mail). */
  confirm(email: string, now?: Date): boolean;
  unsubscribe(email: string): void;
  /** Shows the form again on this device ("use another address"). */
  forget(): void;
}

/** Newsletter subscriptions (a stand-in for the e-mail marketing service). */
export const useNewsletterStore = createPersistedStore<NewsletterState>(
  {
    name: "newsletter",
    partialize: ({ subscriptions, currentEmail }) => ({ subscriptions, currentEmail }),
  },
  (set, get) => ({
    subscriptions: [],
    currentEmail: null,
    subscribe: (raw, source = "footer", now = new Date()) => {
      if (!isValidEmail(raw)) return "invalid";
      const email = normalizeEmail(raw);
      const existing = get().subscriptions.find((item) => item.email === email);
      if (existing?.status === "confirmed") {
        set({ currentEmail: email });
        return "already_confirmed";
      }
      const pending: NewsletterSubscription = {
        email,
        status: "pending",
        source,
        requestedAt: now.toISOString(),
        confirmedAt: null,
        consentVersion: NEWSLETTER_CONSENT_VERSION,
      };
      set((state) => ({
        currentEmail: email,
        subscriptions: [...state.subscriptions.filter((item) => item.email !== email), pending],
      }));
      return "pending";
    },
    confirm: (raw, now = new Date()) => {
      const email = normalizeEmail(raw);
      const existing = get().subscriptions.find((item) => item.email === email);
      if (!existing) return false;
      if (existing.status === "confirmed") return true;
      set((state) => ({
        subscriptions: state.subscriptions.map((item) =>
          item.email === email
            ? { ...item, status: "confirmed", confirmedAt: now.toISOString() }
            : item
        ),
      }));
      return true;
    },
    unsubscribe: (raw) => {
      const email = normalizeEmail(raw);
      set((state) => ({
        subscriptions: state.subscriptions.filter((item) => item.email !== email),
        currentEmail: state.currentEmail === email ? null : state.currentEmail,
      }));
    },
    forget: () => set({ currentEmail: null }),
  })
);

export const subscriptionFor = (
  subscriptions: readonly NewsletterSubscription[],
  email: string | null | undefined
) => (email ? (subscriptions.find((item) => item.email === normalizeEmail(email)) ?? null) : null);

/** The subscription shown on this device (reactive), or null. */
export const useCurrentSubscription = () =>
  useNewsletterStore((state) => subscriptionFor(state.subscriptions, state.currentEmail));
