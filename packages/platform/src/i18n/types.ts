import type { MessageRegistry } from "./registry";

type RegisteredKey = {
  [Bundle in keyof MessageRegistry]: keyof MessageRegistry[Bundle] & string;
}[keyof MessageRegistry];

/**
 * Every translation key of the bundles registered in this program (see `registry.ts`). Code that
 * sees no registered bundle (the platform package on its own) accepts any string.
 */
export type MessageKey = [RegisteredKey] extends [never] ? string : RegisteredKey;

/** Plural forms follow `Intl.PluralRules` categories; `zero` is also used for an exact 0. */
export interface PluralMessage {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

export type Message = string | PluralMessage;

/** A complete translation of one bundle: every key of its English source `Source`. */
export type MessagesOf<Source> = { [Key in keyof Source]: Message };

/** The active language's strings (every registered bundle merged). */
export type Dictionary = Partial<Record<string, Message>>;

export type TranslationValues = Record<string, string | number>;
