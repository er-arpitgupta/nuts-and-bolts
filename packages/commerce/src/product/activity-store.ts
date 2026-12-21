import { createPersistedStore } from "@nb/platform/lib/persisted-store";

export const COMPARE_LIMIT = 4;
export const RECENT_LIMIT = 12;

interface ProductActivityState {
  /** Products picked for side-by-side comparison (device level). */
  compare: number[];
  /** Most recent first. */
  recentlyViewed: number[];
  toggleCompare(productId: number): "added" | "removed" | "full";
  removeFromCompare(productId: number): void;
  clearCompare(): void;
  markViewed(productId: number): void;
  clearRecent(): void;
}

export const useProductActivity = createPersistedStore<ProductActivityState>(
  {
    name: "activity",
    partialize: ({ compare, recentlyViewed }) => ({ compare, recentlyViewed }),
  },
  (set, get) => ({
    compare: [],
    recentlyViewed: [],
    toggleCompare(productId) {
      const { compare } = get();
      if (compare.includes(productId)) {
        set({ compare: compare.filter((id) => id !== productId) });
        return "removed";
      }
      if (compare.length >= COMPARE_LIMIT) return "full";
      set({ compare: [...compare, productId] });
      return "added";
    },
    removeFromCompare: (productId) =>
      set((state) => ({ compare: state.compare.filter((id) => id !== productId) })),
    clearCompare: () => set({ compare: [] }),
    markViewed: (productId) =>
      set((state) => ({
        recentlyViewed: [productId, ...state.recentlyViewed.filter((id) => id !== productId)].slice(
          0,
          RECENT_LIMIT
        ),
      })),
    clearRecent: () => set({ recentlyViewed: [] }),
  })
);
