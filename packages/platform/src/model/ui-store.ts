import { create } from "zustand";

/** App-wide UI state that is not persisted: open drawers and dialogs, cart badge animation. */
interface UiState {
  cartOpen: boolean;
  paletteOpen: boolean;
  shortcutsOpen: boolean;
  mobileMenuOpen: boolean;
  /** Incremented on every add-to-cart, so the cart icon can replay its "bump" animation. */
  cartBump: number;
  set(patch: Partial<Omit<UiState, "set" | "bumpCart">>): void;
  bumpCart(): void;
}

export const useUiStore = create<UiState>((set) => ({
  cartOpen: false,
  paletteOpen: false,
  shortcutsOpen: false,
  mobileMenuOpen: false,
  cartBump: 0,
  set: (patch) => set(patch),
  bumpCart: () => set((state) => ({ cartBump: state.cartBump + 1 })),
}));

export const openCart = () => useUiStore.getState().set({ cartOpen: true });
export const openPalette = () => useUiStore.getState().set({ paletteOpen: true });
