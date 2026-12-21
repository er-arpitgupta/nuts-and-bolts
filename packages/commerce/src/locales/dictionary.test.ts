import { describeDictionary } from "@nb/test-utils/dictionary";
import type { Dictionary } from "@nb/platform/i18n";
import core from "@nb/ui/locales/en";
import en from "./en";
import { CHANNEL_KEYS } from "./types";

const sources = import.meta.glob<string>(
  ["/src/**/*.{ts,tsx}", "!/src/**/*.test.{ts,tsx}", "!/src/locales/**"],
  {
    query: "?raw",
    import: "default",
    eager: true,
  }
);

const translations = import.meta.glob<{ default: Dictionary }>("./[a-z][a-z].ts");

describeDictionary({
  name: "Commerce (@nb/commerce)",
  en,
  // Channel keys are supplied by each storefront's bundle.
  visible: { ...core, ...en, ...Object.fromEntries(CHANNEL_KEYS.map((key) => [key, key])) },
  sources,
  load: async (code) => (await translations[`./${code}.ts`]!()).default,
});
