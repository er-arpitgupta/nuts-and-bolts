import { useEffect } from "react";

/**
 * Prints the page with the light palette even when the dark theme is active, so printed and
 * "Save as PDF" documents have dark text on white paper. The theme is restored after printing.
 */
export function useLightPrint(): void {
  useEffect(() => {
    const root = document.documentElement;
    let previous: string | undefined;
    const before = () => {
      previous = root.dataset.theme;
      root.dataset.theme = "light";
    };
    const after = () => {
      if (previous !== undefined) root.dataset.theme = previous;
      previous = undefined;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
      after();
    };
  }, []);
}
