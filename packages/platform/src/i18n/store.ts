import { create } from "zustand";
import { DEFAULT_LANGUAGE, getLanguage, isLanguageCode, type LanguageCode } from "./languages";
import type { Dictionary } from "./types";
import { usePreferences } from "../preferences/store";

type Loader = () => Promise<{ default: Dictionary }>;

/**
 * One package's strings: a lazy loader per language, English included. Every package or app that
 * ships strings exports one (e.g. `coreLocales` from @nb/ui); the app passes them all to
 * `initI18n`, and the loaded dictionaries are merged. Each language of each bundle is its own
 * chunk, so the start-up bundle carries no dictionary.
 */
export type LocaleBundle = Record<LanguageCode, Loader>;

interface I18nState {
  language: LanguageCode;
  messages: Dictionary;
  loading: boolean;
}

export const useI18nStore = create<I18nState>(() => ({
  language: DEFAULT_LANGUAGE,
  messages: {},
  loading: false,
}));

let bundles: readonly LocaleBundle[] = [];

async function loadDictionary(code: LanguageCode): Promise<Dictionary> {
  const parts = await Promise.all(bundles.map((bundle) => bundle[code]()));
  return Object.assign({}, ...parts.map((part) => part.default)) as Dictionary;
}

function applyDocumentLanguage(code: LanguageCode) {
  const language = getLanguage(code);
  document.documentElement.lang = language.code;
  document.documentElement.dir = language.dir;
}

let requestId = 0;

/**
 * Loads a language and makes it active. If the download fails, English is tried instead (unless
 * English itself failed). Concurrent calls resolve in order: only the last request is applied.
 */
export async function setLanguage(code: LanguageCode): Promise<void> {
  const target = isLanguageCode(code) ? code : DEFAULT_LANGUAGE;
  const id = ++requestId;
  useI18nStore.setState({ loading: true });
  let messages: Dictionary;
  try {
    messages = await loadDictionary(target);
  } catch (error) {
    console.error(`[i18n] could not load "${target}"`, error);
    if (id === requestId) useI18nStore.setState({ loading: false });
    if (target !== DEFAULT_LANGUAGE && !Object.keys(useI18nStore.getState().messages).length)
      return setLanguage(DEFAULT_LANGUAGE);
    return;
  }
  if (id !== requestId) return;
  applyDocumentLanguage(target);
  useI18nStore.setState({ language: target, messages, loading: false });
  if (usePreferences.getState().language !== target)
    usePreferences.getState().setLanguageCode(target);
}

/**
 * Registers the app's string bundles, loads the saved language before the first render and
 * follows language changes made in other tabs.
 */
export async function initI18n(localeBundles: readonly LocaleBundle[]): Promise<void> {
  bundles = localeBundles;
  await setLanguage(usePreferences.getState().language);
  usePreferences.subscribe((state) => {
    if (state.language !== useI18nStore.getState().language) void setLanguage(state.language);
  });
}
