import { createPersistedStore } from "@nb/platform/lib/persisted-store";

export interface WishlistItem {
  productId: number;
  variantId: string | null;
  addedAt: string;
  /** Price when it was saved, so the wishlist can show price drops. */
  priceAtAdd: number;
}

interface WishlistState {
  items: WishlistItem[];
  toggle(item: Omit<WishlistItem, "addedAt">): boolean;
  add(item: Omit<WishlistItem, "addedAt">): void;
  remove(productId: number): void;
  clear(): void;
}

/** The device's wishlist (works for guests; signed-in customers keep it across visits). */
export const useWishlistStore = createPersistedStore<WishlistState>(
  { name: "wishlist", partialize: ({ items }) => ({ items }) },
  (set, get) => ({
    items: [],
    toggle: (item) => {
      const saved = get().items.some((current) => current.productId === item.productId);
      if (saved) get().remove(item.productId);
      else get().add(item);
      return !saved;
    },
    add: (item) =>
      set((state) =>
        state.items.some((current) => current.productId === item.productId)
          ? state
          : { items: [{ ...item, addedAt: new Date().toISOString() }, ...state.items] }
      ),
    remove: (productId) =>
      set((state) => ({ items: state.items.filter((item) => item.productId !== productId) })),
    clear: () => set({ items: [] }),
  })
);

export const useIsWishlisted = (productId: number) =>
  useWishlistStore((state) => state.items.some((item) => item.productId === productId));

export const useWishlistCount = () => useWishlistStore((state) => state.items.length);

/** Shareable form of a wishlist: product ids in the URL (`/wishlist/shared/12-48-90`). */
export const wishlistShareId = (items: readonly Pick<WishlistItem, "productId">[]) =>
  items.map((item) => item.productId).join("-");

export const parseWishlistShareId = (id: string) =>
  [...new Set(id.split("-").map(Number))].filter((value) => Number.isInteger(value) && value > 0);
