import { createPersistedStore } from "@nb/platform/lib/persisted-store";

interface StorePreferenceState {
  /** Branch id of the customer's store on this device (null = none chosen). */
  storeId: string | null;
  setStore(storeId: string | null): void;
}

/** The customer's preferred store for click & collect and opening hours (per device). */
const useStorePreference = createPersistedStore<StorePreferenceState>(
  { name: "store-preference", partialize: ({ storeId }) => ({ storeId }) },
  (set) => ({
    storeId: null,
    setStore: (storeId) => set({ storeId }),
  })
);

/** The preferred store id (reactive). */
export const usePreferredStoreId = () => useStorePreference((state) => state.storeId);

/** Non-reactive read, e.g. to pre-select the store at checkout. */
export const getPreferredStoreId = () => useStorePreference.getState().storeId;

/** Sets or clears the preferred store; choosing the current store again clears it. */
export function togglePreferredStore(storeId: string): boolean {
  const current = useStorePreference.getState().storeId;
  const next = current === storeId ? null : storeId;
  useStorePreference.getState().setStore(next);
  return next !== null;
}

/** The preferred store first; the others keep their order. */
export function sortByPreference<T extends { id: string }>(
  stores: readonly T[],
  preferredId: string | null
): T[] {
  return [...stores].sort((a, b) => Number(b.id === preferredId) - Number(a.id === preferredId));
}
