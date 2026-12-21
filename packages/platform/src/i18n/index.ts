export { useI18n, type I18n } from "./useI18n";
export { Trans } from "./Trans";
export { initI18n, setLanguage, useI18nStore, type LocaleBundle } from "./store";
export { LANGUAGES, getLanguage, isLanguageCode, type LanguageCode } from "./languages";
export { interpolate, placeholdersOf, selectPlural, translate } from "./translate";
export type {
  Dictionary,
  Message,
  MessageKey,
  MessagesOf,
  PluralMessage,
  TranslationValues,
} from "./types";
export type { MessageRegistry } from "./registry";
