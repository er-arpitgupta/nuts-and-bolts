import { useMemo, useState } from "react";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { normalizeCode, usePromotions } from "@/entities/promotion";
import { useCatalog } from "@/entities/product/api/catalog";
import type { RetailProduct } from "@/entities/product/model/types";
import {
  addLine,
  cartUnitCount,
  hydrateCart,
  itemsSavings,
  itemsSubtotal,
  removeLine,
  setLineQuantity,
  type AddOptions,
  type CartLine,
} from "./cart";

interface CartState {
  lines: CartLine[];
  /** "Save for later" lines (kept out of the order). */
  saved: CartLine[];
  /** Promotion codes the customer entered (validated when totals are computed). */
  codes: string[];
  /** Gift card codes to pay with. */
  giftCards: string[];
  giftMessage: string;
  /** Last change, for the abandoned-cart reminder. */
  updatedAt: string | null;
  setLines(updater: (lines: CartLine[]) => CartLine[]): void;
  setSaved(updater: (lines: CartLine[]) => CartLine[]): void;
  setCodes(codes: string[]): void;
  setGiftCards(codes: string[]): void;
  setGiftMessage(message: string): void;
  clear(): void;
}

/** The device's cart: guests and signed-in customers alike (B2C carts don't need an account). */
export const useCartStore = createPersistedStore<CartState>(
  {
    name: "cart",
    partialize: ({ lines, saved, codes, giftCards, giftMessage, updatedAt }) => ({
      lines,
      saved,
      codes,
      giftCards,
      giftMessage,
      updatedAt,
    }),
  },
  (set) => ({
    lines: [],
    saved: [],
    codes: [],
    giftCards: [],
    giftMessage: "",
    updatedAt: null,
    setLines: (updater) =>
      set((state) => ({ lines: updater(state.lines), updatedAt: new Date().toISOString() })),
    setSaved: (updater) => set((state) => ({ saved: updater(state.saved) })),
    setCodes: (codes) => set({ codes }),
    setGiftCards: (giftCards) => set({ giftCards }),
    setGiftMessage: (giftMessage) => set({ giftMessage }),
    clear: () =>
      set({
        lines: [],
        codes: [],
        giftCards: [],
        giftMessage: "",
        updatedAt: new Date().toISOString(),
      }),
  })
);

const store = () => useCartStore.getState();

/** Imperative cart operations (PDP, cards, quick view, buy again, wishlist…). */
export const cartActions = {
  add(product: RetailProduct, options?: AddOptions) {
    store().setLines((lines) => addLine(lines, product, options));
  },
  setQuantity(key: string, quantity: unknown, product: RetailProduct | null) {
    store().setLines((lines) => setLineQuantity(lines, key, quantity, product));
  },
  remove(key: string) {
    store().setLines((lines) => removeLine(lines, key));
  },
  /** Puts back a removed line (undo). */
  restore(line: CartLine) {
    store().setLines((lines) =>
      lines.some((current) => current.key === line.key) ? lines : [...lines, line]
    );
  },
  toggleGiftWrap(key: string) {
    store().setLines((lines) =>
      lines.map((line) => (line.key === key ? { ...line, giftWrap: !line.giftWrap } : line))
    );
  },
  saveForLater(key: string) {
    const line = store().lines.find((candidate) => candidate.key === key);
    if (!line) return;
    store().setLines((lines) => removeLine(lines, key));
    store().setSaved((saved) => [...removeLine(saved, key), line]);
  },
  moveToCart(key: string, product: RetailProduct) {
    const line = store().saved.find((candidate) => candidate.key === key);
    if (!line) return;
    store().setSaved((saved) => removeLine(saved, key));
    store().setLines((lines) =>
      addLine(lines, product, {
        variantId: line.variantId,
        quantity: line.quantity,
        subscription: line.subscription,
      })
    );
  },
  removeSaved(key: string) {
    store().setSaved((saved) => removeLine(saved, key));
  },
  applyCode(code: string) {
    const normalized = normalizeCode(code);
    if (normalized && !store().codes.includes(normalized))
      store().setCodes([...store().codes, normalized]);
  },
  removeCode(code: string) {
    store().setCodes(store().codes.filter((current) => current !== normalizeCode(code)));
  },
  clear() {
    store().clear();
  },
};

/** Units in the cart (header badge). */
export const useCartCount = () => useCartStore((state) => cartUnitCount(state.lines));

/**
 * The cart joined with the catalogue and today's prices (flash sales, subscribe & save).
 * `now` is fixed for the component's lifetime, so prices don't change while the cart is open.
 */
export function useCartItems() {
  const catalog = useCatalog();
  const promotions = usePromotions();
  const lines = useCartStore((state) => state.lines);
  const saved = useCartStore((state) => state.saved);
  const [now] = useState(() => Date.now());
  return useMemo(() => {
    const items = hydrateCart(lines, catalog.byId, promotions, now);
    return {
      lines,
      items,
      savedItems: hydrateCart(saved, catalog.byId, promotions, now),
      subtotal: itemsSubtotal(items),
      savings: itemsSavings(items),
      count: cartUnitCount(lines),
      isEmpty: lines.length === 0,
      /** Lines whose product is not in the catalogue (yet): it may still be loading. */
      unresolved: lines.length - items.length,
      catalogStatus: catalog.status,
      now,
    };
  }, [lines, saved, catalog.byId, catalog.status, promotions, now]);
}
