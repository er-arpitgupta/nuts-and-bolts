import type { MessagesOf } from "@nb/platform/i18n";
import type en from "./en";

/** A complete translation of the Nuts & Bolts Trade bundle. */
export type TradeMessages = MessagesOf<typeof en>;

declare module "@nb/platform/i18n/registry" {
  interface MessageRegistry {
    trade: typeof en;
  }
}
