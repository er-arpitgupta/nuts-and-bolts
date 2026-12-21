import { createPersistedStore } from "@nb/platform/lib/persisted-store";

const MAX = 8;

/** Recent catalogue searches on this device (shown in the search box and command palette). */
export const useSearchHistory = createPersistedStore<{
  terms: string[];
  add(term: string): void;
  clear(): void;
}>({ name: "search-history", partialize: ({ terms }) => ({ terms }) }, (set) => ({
  terms: [],
  add: (term) =>
    set((state) => {
      const value = term.trim();
      if (!value) return state;
      return {
        terms: [
          value,
          ...state.terms.filter((item) => item.toLowerCase() !== value.toLowerCase()),
        ].slice(0, MAX),
      };
    }),
  clear: () => set({ terms: [] }),
}));
