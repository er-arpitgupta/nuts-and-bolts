import { flushSync } from "react-dom";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { usePreferences, type ThemePreference } from "../preferences/store";

export type ResolvedTheme = "light" | "dark";

const DARK_QUERY = "(prefers-color-scheme: dark)";
const THEME_COLORS: Record<ResolvedTheme, string> = { light: "#ffffff", dark: "#0b0f19" };

const systemPrefersDark = () =>
  typeof window !== "undefined" && Boolean(window.matchMedia?.(DARK_QUERY).matches);

export const resolveTheme = (preference: ThemePreference, systemDark: boolean): ResolvedTheme =>
  preference === "system" ? (systemDark ? "dark" : "light") : preference;

export function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
}

/** Keeps <html data-theme> in sync with the preference and, for "system", the OS setting. */
export function initTheme(): void {
  const sync = () => applyTheme(resolveTheme(usePreferences.getState().theme, systemPrefersDark()));
  sync();
  usePreferences.subscribe((state, previous) => {
    if (state.theme !== previous.theme) sync();
  });
  window.matchMedia?.(DARK_QUERY).addEventListener?.("change", sync);
}

/**
 * Changes the theme. When the browser supports view transitions (and motion is allowed), the new
 * theme is revealed as a circle growing from the control the user clicked.
 */
export function setThemePreference(preference: ThemePreference, origin?: { x: number; y: number }) {
  const set = () => usePreferences.getState().setTheme(preference);
  const current = document.documentElement.dataset.theme;
  const next = resolveTheme(preference, systemPrefersDark());
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  if (!document.startViewTransition || reduceMotion || current === next) {
    set();
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 0;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  const root = document.documentElement;
  root.classList.add("theme-switching");
  const transition = document.startViewTransition(() => flushSync(set));
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: 480,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      )
    )
    .catch(() => undefined);
  transition.finished.finally(() => root.classList.remove("theme-switching"));
}

export function useTheme() {
  const preference = usePreferences((state) => state.theme);
  const systemDark = useMediaQuery(DARK_QUERY);
  return {
    preference,
    resolved: resolveTheme(preference, systemDark),
    setPreference: setThemePreference,
  };
}
