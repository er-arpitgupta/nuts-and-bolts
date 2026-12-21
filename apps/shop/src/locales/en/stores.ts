import type { Message } from "@nb/platform/i18n";

/** Store locator and click & collect (owner: content). */
export default {
  "stores.title": "Find a store",
  "stores.metaDescription":
    "Find a Nuts & Bolts Shop store near you: addresses, opening hours, directions and free click & collect.",
  "stores.hero.eyebrow": "Stores & click & collect",
  "stores.hero.title": "Visit us, or collect for free",
  "stores.hero.body":
    "Eight stores across North America, open six days a week. Order online and collect in store for free, or return and exchange items in person.",
  "stores.search.label": "Search stores",
  "stores.search.placeholder": "City, province, state or postal code",
  "stores.results": {
    zero: "No stores match “{query}”",
    one: "{count} store",
    other: "{count} stores",
  },
  "stores.noResults.title": "No stores found",
  "stores.noResults.body": "Try a city name, a state or province (like AB or NS) or a postal code.",
  "stores.noResults.clear": "Show all stores",
  "stores.myStore": "My store",
  "stores.setMyStore": "Set as my store",
  "stores.setMyStoreNamed": "Set {store} as my store",
  "stores.unsetMyStore": "Remove {store} as my store",
  "stores.saved": "{store} is now your store",
  "stores.savedBody": "We'll show it first here and suggest it for click & collect.",
  "stores.removed": "{store} is no longer your store",
  "stores.collect.title": "How click & collect works",
  "stores.collect.description": "Free on every order, usually ready within 2 hours.",
  "stores.collect.step1.title": "Choose click & collect",
  "stores.collect.step1.body":
    "Pick the store that suits you at checkout. Collection is always free, whatever you spend.",
  "stores.collect.step2.title": "We get it ready",
  "stores.collect.step2.body":
    "Most orders are ready within 2 hours during opening hours. We'll notify you when yours is.",
  "stores.collect.step3.title": "Pick it up",
  "stores.collect.step3.body":
    "Show your order number at the counter. We keep orders for 7 days, and you can return items in any store.",
  "stores.listTitle": "Our stores",
} satisfies Record<`stores.${string}`, Message>;
