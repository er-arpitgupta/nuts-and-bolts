import { describe, expect, it } from "vitest";
import { LANGUAGES, placeholdersOf, type Dictionary, type Message } from "@nb/platform/i18n";

/**
 * Standard checks for a translation bundle:
 *  - no English message is empty;
 *  - every literal `t("key")` in the bundle's source exists in the strings that code can see
 *    (`visible`: this bundle plus the shared bundles below it);
 *  - every key in `required` (strings shared packages expect the app to supply) exists in English;
 *  - every other language has the same keys, placeholders and plural shapes as English.
 * `sources` comes from `import.meta.glob(…, { query: "?raw", import: "default", eager: true })`
 * in the calling test (globs are resolved per project).
 */
export function describeDictionary({
  name,
  en,
  visible = en,
  required = [],
  sources,
  load,
}: {
  name: string;
  en: Dictionary;
  visible?: Dictionary;
  required?: readonly string[];
  sources: Record<string, string>;
  load: (code: string) => Promise<Dictionary>;
}) {
  describe(`${name} dictionary`, () => {
    it("has no empty English messages", () => {
      for (const [key, message] of Object.entries(en)) {
        const texts = typeof message === "string" ? [message] : Object.values(message ?? {});
        expect(
          texts.every((text) => String(text).trim().length > 0),
          key
        ).toBe(true);
      }
    });

    it("covers every literal t() key used in the source", () => {
      const missing = new Set<string>();
      for (const [file, source] of Object.entries(sources)) {
        for (const match of source.matchAll(/\bt\(\s*"([a-zA-Z0-9_.-]+)"/g)) {
          if (!(match[1]! in visible)) missing.add(`${match[1]} (${file})`);
        }
      }
      expect(Object.keys(sources).length).toBeGreaterThan(0);
      expect([...missing]).toEqual([]);
    });

    it("supplies the keys the shared packages expect from the app", () => {
      expect(required.filter((key) => !(key in en))).toEqual([]);
    });

    const languages = LANGUAGES.map((language) => language.code).filter((code) => code !== "en");
    it.each(languages)(
      "%s has every key, placeholder and plural shape of English",
      async (code) => {
        const messages = await load(code);
        for (const key of Object.keys(en))
          expect(messages[key], `${code}: missing ${key}`).toBeDefined();
        for (const [key, message] of Object.entries(messages) as Array<[string, Message]>) {
          const source = en[key];
          expect(source, `${code}: unknown key ${key}`).toBeDefined();
          expect(placeholdersOf(message), `${code}: placeholders of ${key}`).toEqual(
            placeholdersOf(source!)
          );
          expect(typeof message === "object", `${code}: plural shape of ${key}`).toBe(
            typeof source === "object"
          );
          if (typeof message === "object")
            expect(message.other, `${code}: ${key}.other`).toBeTruthy();
        }
      }
    );
  });
}
