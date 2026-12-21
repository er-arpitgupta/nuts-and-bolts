import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { indexById, useCatalog } from "@/entities/product/api/catalog";
import type { Product } from "@/entities/product/model/types";
import { useCurrentCompany, useCurrentUser } from "@/entities/user/model/hooks";
import {
  addLine,
  cartUnitCount,
  computeTotals,
  hydrateCart,
  mergeLines,
  removeLine,
  setLineQuantity,
  type CartLine,
  type ShippingMethod,
} from "./cart";

interface CartState {
  carts: Record<string, CartLine[]>;
  setLines(userId: string, updater: (lines: CartLine[]) => CartLine[]): void;
}

/** One cart per user (B2B carts need an account: prices are account-specific). */
export const useCartStore = createPersistedStore<CartState>(
  // Only the lines are stored (promo codes saved by earlier versions are dropped on the next save).
  { name: "carts", partialize: ({ carts }) => ({ carts }) },
  (set) => ({
    carts: {},
    setLines: (userId, updater) =>
      set((state) => ({ carts: { ...state.carts, [userId]: updater(state.carts[userId] ?? []) } })),
  })
);

const EMPTY: CartLine[] = [];

/** Imperative cart operations for a user (used by hooks, quick order, lists and quotes). */
export const cartActions = {
  add(userId: string, product: Product, quantity: number) {
    useCartStore.getState().setLines(userId, (lines) => addLine(lines, product, quantity));
  },
  setQuantity(userId: string, product: Product, quantity: unknown) {
    useCartStore.getState().setLines(userId, (lines) => setLineQuantity(lines, product, quantity));
  },
  remove(userId: string, productId: number) {
    useCartStore.getState().setLines(userId, (lines) => removeLine(lines, productId));
  },
  clear(userId: string) {
    useCartStore.getState().setLines(userId, () => []);
  },
  merge(
    userId: string,
    additions: ReadonlyArray<{ productId: number; quantity: number }>,
    products: Product[],
    { replace = false } = {}
  ) {
    useCartStore
      .getState()
      .setLines(userId, (lines) =>
        mergeLines(replace ? [] : lines, additions, indexById(products))
      );
  },
  /** Puts quote lines in the cart at the agreed prices (replacing the same products). */
  addQuoted(
    userId: string,
    lines: Array<Required<Pick<CartLine, "productId" | "quantity" | "quote">>>
  ) {
    useCartStore
      .getState()
      .setLines(userId, (current) => [
        ...current.filter((line) => !lines.some((quoted) => quoted.productId === line.productId)),
        ...lines.map((line) => ({ ...line, addedAt: new Date().toISOString() })),
      ]);
  },
};

/** Number of units in the signed-in user's cart (header badge). */
export function useCartCount(): number {
  const user = useCurrentUser();
  return useCartStore((state) => (user ? cartUnitCount(state.carts[user.id] ?? EMPTY) : 0));
}

/**
 * The signed-in user's cart joined with the catalogue: items with tier prices, totals and bound
 * actions. `shippingMethod` only changes the totals (checkout passes the chosen method).
 */
export function useCart({ shippingMethod = "standard" }: { shippingMethod?: ShippingMethod } = {}) {
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const catalog = useCatalog();
  const userId = user?.id ?? null;
  const lines = useCartStore(
    useShallow((state) => (userId ? (state.carts[userId] ?? EMPTY) : EMPTY))
  );

  return useMemo(() => {
    const items = hydrateCart(lines, catalog.byId);
    const totals = computeTotals(items, { shippingMethod, taxExempt: company?.taxExempt });
    const require = () => {
      if (!userId) throw new Error("Cart actions need a signed-in user");
      return userId;
    };
    return {
      userId,
      lines,
      items,
      totals,
      /** Lines whose product is missing from the catalogue (e.g. while it is loading). */
      unresolved: lines.length - items.length,
      catalogStatus: catalog.status,
      isEmpty: lines.length === 0,
      add: (product: Product, quantity: number) => cartActions.add(require(), product, quantity),
      setQuantity: (product: Product, quantity: unknown) =>
        cartActions.setQuantity(require(), product, quantity),
      remove: (productId: number) => cartActions.remove(require(), productId),
      clear: () => cartActions.clear(require()),
      merge: (
        additions: ReadonlyArray<{ productId: number; quantity: number }>,
        options?: { replace?: boolean }
      ) => cartActions.merge(require(), additions, catalog.products, options),
      quantityOf: (productId: number) =>
        lines.find((line) => line.productId === productId)?.quantity ?? 0,
    };
  }, [
    lines,
    catalog.byId,
    catalog.products,
    catalog.status,
    shippingMethod,
    company?.taxExempt,
    userId,
  ]);
}
