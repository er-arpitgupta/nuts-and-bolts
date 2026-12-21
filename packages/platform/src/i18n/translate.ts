import type { Message, PluralMessage, TranslationValues } from "./types";

const pluralRulesCache = new Map<string, Intl.PluralRules>();
const numberFormatCache = new Map<string, Intl.NumberFormat>();

function pluralRules(locale: string) {
  let rules = pluralRulesCache.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(locale);
    pluralRulesCache.set(locale, rules);
  }
  return rules;
}

function formatNumber(value: number, locale: string) {
  let format = numberFormatCache.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(locale);
    numberFormatCache.set(locale, format);
  }
  return format.format(value);
}

export function selectPlural(message: PluralMessage, count: number, locale: string): string {
  if (count === 0 && message.zero !== undefined) return message.zero;
  const category = pluralRules(locale).select(count) as keyof PluralMessage;
  return message[category] ?? message.other;
}

/** Replaces `{name}` placeholders; numbers are formatted for the locale (1234 → "1,234"). */
export function interpolate(
  template: string,
  values: TranslationValues | undefined,
  locale: string
) {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    if (!(name in values)) return match;
    const value = values[name];
    return typeof value === "number" ? formatNumber(value, locale) : String(value);
  });
}

/**
 * Looks `key` up in `messages`, then in `fallback` (English). Plural messages pick their form from
 * `values.count`. Unknown keys return the key itself so missing strings are visible, not blank.
 */
export function translate(
  messages: Partial<Record<string, Message>>,
  fallback: Partial<Record<string, Message>>,
  key: string,
  values: TranslationValues | undefined,
  locale: string
): string {
  const entry = messages[key] ?? fallback[key];
  if (entry === undefined) return key;
  const template =
    typeof entry === "string" ? entry : selectPlural(entry, Number(values?.count ?? 0), locale);
  return interpolate(template, values, locale);
}

/** Placeholder names used by a message, for parity tests between languages. */
export function placeholdersOf(message: Message): string[] {
  const texts = typeof message === "string" ? [message] : Object.values(message);
  const names = new Set<string>();
  for (const text of texts)
    for (const match of String(text).matchAll(/\{(\w+)\}/g)) names.add(match[1]!);
  return [...names].sort();
}
