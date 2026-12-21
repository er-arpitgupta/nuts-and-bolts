import type { LocaleBundle } from "@nb/platform/i18n";

/** Lazy loaders for the storefront's strings, one chunk per language (merged with the shared packages' strings). */
export const tradeLocales: LocaleBundle = {
  en: () => import("./en"),
  es: () => import("./es"),
  fr: () => import("./fr"),
  de: () => import("./de"),
  pt: () => import("./pt"),
  it: () => import("./it"),
  nl: () => import("./nl"),
  pl: () => import("./pl"),
  ru: () => import("./ru"),
  tr: () => import("./tr"),
  ar: () => import("./ar"),
  hi: () => import("./hi"),
  id: () => import("./id"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
};
