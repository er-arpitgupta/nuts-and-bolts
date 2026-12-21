import { STORAGE_PREFIX } from "@nb/platform/lib/persisted-store";
import type { ConsentChoices } from "./store";

/** Consent categories (labels: `consent.category.<id>.title|description|purposes`). */
type ConsentCategoryId = "necessary" | "analytics" | "marketing" | "personalization";

interface ConsentCategory {
  id: ConsentCategoryId;
  /** Strictly necessary storage cannot be switched off. */
  required: boolean;
  /** Browser storage entries (localStorage keys) the category covers. */
  storage: readonly string[];
}

/**
 * What each category stores on the device. The Shop keeps its data in localStorage (no
 * third-party cookies); the cookie policy and the consent dialog list the same entries.
 */
export const CONSENT_CATEGORIES: readonly ConsentCategory[] = [
  {
    id: "necessary",
    required: true,
    storage: [
      `${STORAGE_PREFIX}session`,
      `${STORAGE_PREFIX}cart`,
      `${STORAGE_PREFIX}consent`,
      `${STORAGE_PREFIX}consent-log`,
      `${STORAGE_PREFIX}prefs`,
      `${STORAGE_PREFIX}chat`,
      `${STORAGE_PREFIX}newsletter`,
      `${STORAGE_PREFIX}store-preference`,
    ],
  },
  { id: "analytics", required: false, storage: [`${STORAGE_PREFIX}analytics`] },
  { id: "marketing", required: false, storage: [`${STORAGE_PREFIX}attribution`] },
  {
    id: "personalization",
    required: false,
    storage: [`${STORAGE_PREFIX}activity`, `${STORAGE_PREFIX}search-history`],
  },
];

/** The optional categories as consent choices ("necessary" is always on). */
export const OPTIONAL_CATEGORIES = [
  "analytics",
  "marketing",
  "personalization",
] as const satisfies readonly (keyof ConsentChoices)[];
