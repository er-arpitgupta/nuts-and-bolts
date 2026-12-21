import { useSyncExternalStore } from "react";

/** Live result of a CSS media query (false during server rendering). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia?.(query);
      list?.addEventListener?.("change", onChange);
      return () => list?.removeEventListener?.("change", onChange);
    },
    () => Boolean(window.matchMedia?.(query).matches),
    () => false
  );
}

/** Tailwind `md` breakpoint (48rem): grid view and the desktop header start here. */
export const useIsDesktop = () => useMediaQuery("(min-width: 48rem)");
export const useIsLargeScreen = () => useMediaQuery("(min-width: 64rem)");
