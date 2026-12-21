import { createPersistedStore } from "@nb/platform/lib/persisted-store";

/** The postcode the shopper last checked delivery for (device level). */
export const useDeliveryPostcode = createPersistedStore<{
  postcode: string;
  setPostcode(postcode: string): void;
}>({ name: "delivery-postcode", partialize: ({ postcode }) => ({ postcode }) }, (set) => ({
  postcode: "",
  setPostcode: (postcode) => set({ postcode }),
}));
