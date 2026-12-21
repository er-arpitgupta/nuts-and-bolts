export { hasConsent, useConsentStore, type ConsentChoices } from "./model/store";
export { CONSENT_CATEGORIES, OPTIONAL_CATEGORIES } from "./model/categories";
export {
  CONSENT_POLICY_VERSION,
  consentRates,
  type ConsentMethod,
  type ConsentRecord,
} from "./model/record";
// The decision log (`decideConsent`, `useConsentLogStore`) is imported from "./model/log" where
// needed: re-exporting it here would create its store (and read storage) on every page.
