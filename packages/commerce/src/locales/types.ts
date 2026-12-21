import type { Message, MessagesOf } from "@nb/platform/i18n";
import type en from "./en";

/** A complete translation of the commerce bundle. */
export type CommerceMessages = MessagesOf<typeof en>;

/**
 * Keys the shared components read but every storefront words for its own customers (a trade
 * buyer asks about quotes, a shopper about returns). They live in each app's bundle; its
 * dictionary test checks they are all present.
 */
export const CHANNEL_KEYS = [
  "account.addresses.labelHint",
  "account.addresses.phoneHint",
  "catalog.availability.in_stock",
  "catalog.availability.low_stock",
  "catalog.availability.out_of_stock",
  "contact.description",
  "contact.form.orderNumberHint",
  "contact.support.helpBody",
  "help.hero.subtitle",
  "help.metaDescription",
  "help.search.placeholder",
  "notifications.emptyBody",
] as const;

export type ChannelKey = (typeof CHANNEL_KEYS)[number];

declare module "@nb/platform/i18n/registry" {
  interface MessageRegistry {
    commerce: typeof en;
    channel: Record<ChannelKey, Message>;
  }
}
