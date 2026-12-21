/**
 * Checks translation files against the English source dictionary.
 *
 * Usage: node tooling/i18n-check.mjs [lang ...]   (no argument = every language)
 *
 * Every package and app owns a dictionary bundle (BUNDLES below): an English source in
 * `<bundle>/en/index.ts` and one `<bundle>/<lang>.ts` per language. Each bundle is checked alone.
 *
 * Reports, per language: missing keys, unknown keys, placeholder differences ({name}), plural
 * shape differences (string vs plural object, missing "other"), markup tag differences
 * (<login>…</login>) and untranslated messages identical to English (a hint, not an error).
 * Exits with code 1 when any error is found.
 */
import { build } from "esbuild";
import { existsSync, readdirSync } from "node:fs";

/** Dictionary bundles, relative to the repository root. */
const BUNDLES = [
  "packages/ui/src/locales",
  "packages/commerce/src/locales",
  "apps/trade/src/locales",
  "apps/shop/src/locales",
].filter((dir) => existsSync(dir));

async function load(entry) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    logLevel: "silent",
  });
  const code = result.outputFiles[0].text;
  return (await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`))
    .default;
}

const texts = (message) => (typeof message === "string" ? [message] : Object.values(message ?? {}));
const names = (message, pattern) =>
  [
    ...new Set(
      texts(message).flatMap((text) => [...String(text).matchAll(pattern)].map((match) => match[1]))
    ),
  ]
    .sort()
    .join(",");
const placeholders = (message) => names(message, /\{(\w+)\}/g);
const tags = (message) => names(message, /<(\w+)>/g);

const requested = process.argv.slice(2);
let failed = false;

for (const LOCALES of BUNDLES) {
  console.log(`\n${LOCALES}`);
  const en = await load(`${LOCALES}/en/index.ts`);
  const languages = requested.length
    ? requested
    : readdirSync(LOCALES)
        .filter((file) => /^[a-z]{2}\.ts$/.test(file))
        .map((file) => file.replace(/\.ts$/, ""));

  for (const language of languages) {
    const messages = await load(`${LOCALES}/${language}.ts`);
    const errors = [];
    let identical = 0;
    for (const [key, source] of Object.entries(en)) {
      const message = messages[key];
      if (message === undefined) {
        errors.push(`missing: ${key}`);
        continue;
      }
      if ((typeof source === "object") !== (typeof message === "object"))
        errors.push(`plural shape: ${key}`);
      if (typeof message === "object" && !message.other)
        errors.push(`plural without "other": ${key}`);
      if (placeholders(source) !== placeholders(message))
        errors.push(
          `placeholders: ${key} (en: ${placeholders(source) || "-"}, ${language}: ${placeholders(message) || "-"})`
        );
      if (tags(source) !== tags(message)) errors.push(`markup tags: ${key}`);
      if (texts(message).some((text) => !String(text).trim())) errors.push(`empty: ${key}`);
      if (JSON.stringify(source) === JSON.stringify(message)) identical += 1;
    }
    for (const key of Object.keys(messages)) if (!(key in en)) errors.push(`unknown key: ${key}`);

    const total = Object.keys(en).length;
    const present = total - errors.filter((error) => error.startsWith("missing")).length;
    console.log(
      `  ${language}: ${present}/${total} keys, ${errors.length} errors, ${identical} identical to English`
    );
    for (const error of errors.slice(0, 40)) console.log(`    - ${error}`);
    if (errors.length > 40) console.log(`    … and ${errors.length - 40} more`);
    if (errors.length) failed = true;
  }
}
process.exit(failed ? 1 : 0);
