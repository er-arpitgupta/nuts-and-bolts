import { BASE_CURRENCY, isCurrencyCode, type CurrencyCode } from "../lib/money";
import { createPersistedStore } from "../lib/persisted-store";
import { detectBrowserLanguage, isLanguageCode, type LanguageCode } from "../i18n/languages";

export type ThemePreference = "light" | "dark" | "system";
export type CatalogView = "grid" | "list";

export interface PreferencesState {
  theme: ThemePreference;
  language: LanguageCode;
  currency: CurrencyCode;
  catalogView: CatalogView;
  pageSize: number;
  setTheme(theme: ThemePreference): void;
  setLanguageCode(language: LanguageCode): void;
  setCurrency(currency: CurrencyCode): void;
  setCatalogView(view: CatalogView): void;
  setPageSize(size: number): void;
}

/**
 * Device-level preferences. `index.html` reads `nb:prefs` before the first paint to apply the
 * theme, language and text direction without a flash; keep the shape in sync with that script.
 */
export const usePreferences = createPersistedStore<PreferencesState>(
  {
    name: "prefs",
    version: 1,
    partialize: ({ theme, language, currency, catalogView, pageSize }) => ({
      theme,
      language,
      currency,
      catalogView,
      pageSize,
    }),
    migrate: (persisted) => {
      const state = (persisted ?? {}) as Partial<PreferencesState>;
      return {
        ...state,
        language: isLanguageCode(state.language) ? state.language : detectBrowserLanguage(),
        currency: isCurrencyCode(state.currency) ? state.currency : BASE_CURRENCY,
      };
    },
  },
  (set) => ({
    theme: "system",
    language: detectBrowserLanguage(),
    currency: BASE_CURRENCY,
    catalogView: "grid",
    pageSize: 24,
    setTheme: (theme) => set({ theme }),
    setLanguageCode: (language) => set({ language }),
    setCurrency: (currency) => set({ currency }),
    setCatalogView: (catalogView) => set({ catalogView }),
    setPageSize: (pageSize) => set({ pageSize }),
  })
);
