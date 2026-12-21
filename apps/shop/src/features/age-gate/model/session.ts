import { create } from "zustand";
import { STORAGE_PREFIX } from "@nb/platform/config/env";

const KEY = `${STORAGE_PREFIX}age-confirmed`;

function read(): boolean {
  try {
    return window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

interface AgeConfirmationState {
  /** The shopper confirmed they are 18 or older during this visit (tab session). */
  confirmed: boolean;
  confirm(): void;
  reset(): void;
}

/** Age confirmation of guests, remembered until the browser tab is closed (sessionStorage). */
export const useAgeConfirmation = create<AgeConfirmationState>((set) => ({
  confirmed: read(),
  confirm() {
    try {
      window.sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode: remembered in memory only */
    }
    set({ confirmed: true });
  },
  reset() {
    try {
      window.sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    set({ confirmed: false });
  },
}));
