import type { Message } from "@nb/platform/i18n";

/** Navigation words used by shared widgets. */
export default {
  "nav.compare": "Compare",
  "nav.main": "Main navigation",
  "nav.allCategories": "All categories",
  "nav.shopAll": "Shop all products",
  "nav.homeLink": "{app} home",
} satisfies Record<`nav.${string}`, Message>;
