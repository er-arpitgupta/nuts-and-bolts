import type { Message } from "@nb/platform/i18n";

/** Cookie consent (owner: content). */
export default {
  "consent.title": "We value your privacy",
  "consent.body":
    "We use strictly necessary storage to run the shop. With your consent, we'd also like to measure how the shop is used, credit the partners who send you and personalise recommendations. Read our <policy>cookie policy</policy>.",
  "consent.acceptAll": "Accept all",
  "consent.rejectAll": "Reject all",
  "consent.customise": "Customise",
  "consent.save": "Save my choices",
  "consent.dialogTitle": "Cookie settings",
  "consent.dialogBody":
    "Choose which optional storage we may use. Strictly necessary storage is always on because the shop can't work without it. You can change your choices at any time.",
  "consent.alwaysOn": "Always on",
  "consent.storage": "Stored on this device",
  "consent.purposes": "Used for",
  "consent.lastSaved": "Your choices were last saved on {date} (cookie policy version {version}).",
  "consent.saved": "Your cookie choices were saved",
  "consent.accepted": "Thanks! All optional categories are allowed",
  "consent.rejected": "Only strictly necessary storage will be used",
  "consent.category.necessary.title": "Strictly necessary",
  "consent.category.necessary.description":
    "Keeps you signed in and remembers your cart, your preferences and your cookie choices. These can't be switched off.",
  "consent.category.necessary.purposes":
    "Sign-in, cart and checkout, language and theme, consent records, chat history, your store",
  "consent.category.analytics.title": "Analytics",
  "consent.category.analytics.description":
    "Helps us understand how the shop is used, which pages work and where checkout gets stuck, so we can improve it.",
  "consent.category.analytics.purposes":
    "Page and product views, cart and checkout steps, searches, A/B tests",
  "consent.category.marketing.title": "Marketing",
  "consent.category.marketing.description":
    "Lets us credit the partner or friend who sent you to us and measure our campaigns.",
  "consent.category.marketing.purposes": "Affiliate and referral attribution, campaign measurement",
  "consent.category.personalization.title": "Personalisation",
  "consent.category.personalization.description":
    "Remembers what you browse so we can show you more relevant products.",
  "consent.category.personalization.purposes":
    "Recently viewed products, recent searches, recommendations",
} satisfies Record<`consent.${string}`, Message>;
