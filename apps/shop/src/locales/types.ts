import type { MessagesOf } from "@nb/platform/i18n";
import type en from "./en";

/** A complete translation of the Nuts & Bolts Shop bundle. */
export type ShopMessages = MessagesOf<typeof en>;

declare module "@nb/platform/i18n/registry" {
  interface MessageRegistry {
    shop: typeof en;
  }
}
