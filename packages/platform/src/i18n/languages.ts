export const LANGUAGES = [
  { code: "en", name: "English", englishName: "English", locale: "en-US", dir: "ltr" },
  { code: "es", name: "Español", englishName: "Spanish", locale: "es-ES", dir: "ltr" },
  { code: "fr", name: "Français", englishName: "French", locale: "fr-FR", dir: "ltr" },
  { code: "de", name: "Deutsch", englishName: "German", locale: "de-DE", dir: "ltr" },
  {
    code: "pt",
    name: "Português (Brasil)",
    englishName: "Portuguese",
    locale: "pt-BR",
    dir: "ltr",
  },
  { code: "it", name: "Italiano", englishName: "Italian", locale: "it-IT", dir: "ltr" },
  { code: "nl", name: "Nederlands", englishName: "Dutch", locale: "nl-NL", dir: "ltr" },
  { code: "pl", name: "Polski", englishName: "Polish", locale: "pl-PL", dir: "ltr" },
  { code: "ru", name: "Русский", englishName: "Russian", locale: "ru-RU", dir: "ltr" },
  { code: "tr", name: "Türkçe", englishName: "Turkish", locale: "tr-TR", dir: "ltr" },
  { code: "ar", name: "العربية", englishName: "Arabic", locale: "ar-u-nu-latn", dir: "rtl" },
  { code: "hi", name: "हिन्दी", englishName: "Hindi", locale: "hi-IN", dir: "ltr" },
  { code: "id", name: "Bahasa Indonesia", englishName: "Indonesian", locale: "id-ID", dir: "ltr" },
  {
    code: "zh",
    name: "简体中文",
    englishName: "Chinese (Simplified)",
    locale: "zh-CN",
    dir: "ltr",
  },
  { code: "ja", name: "日本語", englishName: "Japanese", locale: "ja-JP", dir: "ltr" },
  { code: "ko", name: "한국어", englishName: "Korean", locale: "ko-KR", dir: "ltr" },
] as const;

export type Language = (typeof LANGUAGES)[number];
export type LanguageCode = Language["code"];
export const DEFAULT_LANGUAGE: LanguageCode = "en";

export const isLanguageCode = (value: unknown): value is LanguageCode =>
  LANGUAGES.some((language) => language.code === value);

export const getLanguage = (code: string): Language =>
  LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[0];

/** First supported language from the browser settings, else English. */
export function detectBrowserLanguage(): LanguageCode {
  const preferred =
    typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
  for (const tag of preferred) {
    const base = String(tag).toLowerCase().split("-")[0];
    if (isLanguageCode(base)) return base;
  }
  return DEFAULT_LANGUAGE;
}
