import { describeDictionary } from "@nb/test-utils/dictionary";
import type { Dictionary } from "@nb/platform/i18n";
import en from "./en";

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
  name: "Core (@nb/ui)",
  en,
  sources,
  load: async (code) => (await translations[`./${code}.ts`]!()).default,
});
