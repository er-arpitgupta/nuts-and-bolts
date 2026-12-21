import type { MessagesOf } from "@nb/platform/i18n";
import type en from "./en";

/** A complete translation of the core bundle. */
export type CoreMessages = MessagesOf<typeof en>;

declare module "@nb/platform/i18n/registry" {
  interface MessageRegistry {
    core: typeof en;
  }
}
