export type { Customer, MarketingPreferences } from "./model/types";
export {
  ADULT_AGE,
  ageOn,
  findCustomerByEmail,
  findCustomerByReferral,
  newCustomerRecord,
} from "./model/customer";
export { useCustomersStore, useGuestStore, useSessionStore } from "./model/store";
export { getCurrentCustomer, getCustomer, useCurrentCustomer } from "./model/hooks";
export { logout, startSession, startSessionWatch } from "./api/session";
