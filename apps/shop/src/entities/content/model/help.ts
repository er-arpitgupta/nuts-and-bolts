import {
  BellRing,
  CreditCard,
  Gift,
  Package,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Star,
  Store,
  Truck,
} from "lucide-react";
import type { MessageKey, TranslationValues } from "@nb/platform/i18n";
import { questionKey, type HelpConfig, type HelpEntry } from "@nb/commerce/help";

/**
 * Shop help-centre topics. All text lives in the `help.*` strings:
 * `help.topic.<topic>.title|description` and `help.faq.<topic>.<question>.q|a`.
 * Answers may contain link tags (`<returns>start a return</returns>`) mapped in SHOP_HELP_LINKS
 * and the placeholders of `HelpValues`.
 */
export const SHOP_HELP_TOPICS = [
  { id: "orders", icon: Package, questions: ["track", "status", "change", "cancel", "guest"] },
  { id: "delivery", icon: Truck, questions: ["options", "free", "times", "slots", "missing"] },
  {
    id: "returns",
    icon: RotateCcw,
    questions: ["window", "start", "exchange", "refund", "final-sale"],
  },
  {
    id: "payments",
    icon: CreditCard,
    questions: ["methods", "pay-later", "declined", "currency", "security"],
  },
  { id: "gift-cards", icon: Gift, questions: ["buy", "redeem", "balance", "expiry"] },
  { id: "rewards", icon: Star, questions: ["join", "earn", "redeem", "tiers", "refer"] },
  {
    id: "account",
    icon: ShieldCheck,
    questions: ["create", "password", "export", "delete", "cookies"],
  },
  { id: "sizing", icon: Ruler, questions: ["guide", "between", "fit", "exchange"] },
  {
    id: "alerts",
    icon: BellRing,
    questions: ["back-in-stock", "price-drop", "manage", "preorder"],
  },
  { id: "stores", icon: Store, questions: ["collect", "ready", "find", "returns"] },
] as const satisfies HelpConfig["topics"];

/** Internal links available to answers (and to the chat assistant) as `<tag>text</tag>`. */
export const SHOP_HELP_LINKS = {
  orderStatus: "/order-status",
  orders: "/account/orders",
  returns: "/account/returns",
  returnsPolicy: "/policies/returns",
  shipping: "/policies/shipping",
  privacyPolicy: "/policies/privacy",
  cookies: "/policies/cookies",
  terms: "/policies/terms",
  giftCards: "/gift-cards",
  loyalty: "/account/loyalty",
  privacy: "/account/privacy",
  profile: "/account/profile",
  payments: "/account/payments",
  alerts: "/account/alerts",
  notifications: "/account/notifications",
  wishlist: "/wishlist",
  stores: "/stores",
  contact: "/contact",
  login: "/login",
  register: "/register",
  forgot: "/forgot-password",
  deals: "/deals",
} as const satisfies Record<string, string>;

export const SHOP_HELP: HelpConfig = {
  topics: SHOP_HELP_TOPICS,
  popular: ["orders", "returns", "delivery", "payments"],
  links: SHOP_HELP_LINKS,
};

/** Placeholders the answers use; the help page and the chat assistant fill them in. */
export interface HelpValues extends TranslationValues {
  /** Free-delivery threshold, formatted as money. */
  threshold: string;
  /** Return window in days. */
  days: number;
  /** Gift-card validity in years. */
  years: number;
}

/** Gift cards can be used for this many years after purchase (policies and help agree). */
export const GIFT_CARD_VALIDITY_YEARS = 5;

/**
 * Every question with its translated text (what the help centre searches), for the chat assistant.
 * `translate` is `t` from `useI18n()`.
 */
export function buildHelpEntries(
  translate: (key: MessageKey, values?: TranslationValues) => string,
  values: HelpValues,
  config: HelpConfig = SHOP_HELP
): HelpEntry[] {
  return config.topics.flatMap((topic) =>
    topic.questions.map((question) => ({
      topicId: topic.id,
      questionId: question,
      question: translate(questionKey(topic.id, question, "q")),
      answer: translate(questionKey(topic.id, question, "a"), values),
    }))
  );
}
