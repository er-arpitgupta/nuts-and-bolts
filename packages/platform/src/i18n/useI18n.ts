import { useMemo } from "react";
import { getLanguage } from "./languages";
import { setLanguage, useI18nStore } from "./store";
import { translate } from "./translate";
import type { Message, MessageKey, TranslationValues } from "./types";
import { formatMoney as formatMoneyIn, type CurrencyCode } from "../lib/money";
import { usePreferences } from "../preferences/store";

type DateInput = Date | string | number;
const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/**
 * Translation and locale-aware formatting for the active language and display currency.
 *
 * `t("common.items", { count: 3 })` → "3 items". `tOr` accepts runtime keys (e.g. category slugs)
 * and returns `fallback` when the key is unknown.
 */
export function useI18n() {
  const language = useI18nStore((state) => state.language);
  const messages = useI18nStore((state) => state.messages);
  const loading = useI18nStore((state) => state.loading);
  const currency = usePreferences((state) => state.currency);

  return useMemo(() => {
    const { locale, dir } = getLanguage(language);
    const dictionary = messages as Partial<Record<string, Message>>;
    const dateFormats = new Map<string, Intl.DateTimeFormat>();
    const dateFormat = (options: Intl.DateTimeFormatOptions) => {
      const key = JSON.stringify(options);
      let format = dateFormats.get(key);
      if (!format) {
        format = new Intl.DateTimeFormat(locale, options);
        dateFormats.set(key, format);
      }
      return format;
    };
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

    // Every dictionary is complete (the `Messages` type enforces it), so there is no runtime
    // fallback language; an unknown key renders as the key itself.
    const t = (key: MessageKey, values?: TranslationValues) =>
      translate(dictionary, dictionary, key, values, locale);
    const has = (key: string): key is MessageKey => key in dictionary;
    const tOr = (key: string, fallbackText: string, values?: TranslationValues) =>
      has(key) ? t(key, values) : fallbackText;

    return {
      language,
      locale,
      dir,
      loading,
      currency,
      t,
      tOr,
      has,
      setLanguage,
      formatNumber: (value: number, options?: Intl.NumberFormatOptions) =>
        new Intl.NumberFormat(locale, options).format(value),
      formatPercent: (value: number, maximumFractionDigits = 0) =>
        new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits }).format(value),
      /** Amounts are stored in USD and shown in the display currency. */
      formatMoney: (
        amountUsd: number,
        options: { currency?: CurrencyCode; compact?: boolean } = {}
      ) =>
        formatMoneyIn(amountUsd, options.currency ?? currency, locale, {
          compact: options.compact,
        }),
      formatDate: (value: DateInput, style: "short" | "medium" | "long" = "medium") =>
        dateFormat({ dateStyle: style }).format(new Date(value)),
      formatDateTime: (value: DateInput) =>
        dateFormat({ dateStyle: "medium", timeStyle: "short" }).format(new Date(value)),
      formatMonth: (value: DateInput) =>
        dateFormat({ month: "short", year: "2-digit" }).format(new Date(value)),
      formatRelative: (value: DateInput, now: number = Date.now()) => {
        const seconds = Math.round((new Date(value).getTime() - now) / 1000);
        for (const [unit, size] of RELATIVE_UNITS) {
          if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
        }
        return relative.format(0, "minute");
      },
      formatList: (items: string[], type: Intl.ListFormatType = "conjunction") =>
        new Intl.ListFormat(locale, { style: "long", type }).format(items),
    };
  }, [language, messages, loading, currency]);
}

export type I18n = ReturnType<typeof useI18n>;
