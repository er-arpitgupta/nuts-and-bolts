import type { MessageKey } from "@nb/platform/i18n";

/**
 * Policy pages (/policies/:policy). Structure lives here; the text is in the `policies.*` strings:
 * `policies.<policy>.title|description`, `policies.<policy>.<section>.title` and
 * `policies.<policy>.<section>.p1…pN`. Paragraphs may contain the link tags of POLICY_LINKS and the
 * placeholders of `PolicyValues`, so the rules match the rest of the Shop.
 */

export const POLICY_IDS = ["shipping", "returns", "privacy", "terms", "cookies"] as const;
export type PolicyId = (typeof POLICY_IDS)[number];

/** Interactive blocks some sections show after their text. */
type PolicyWidget = "delivery-options" | "consent-categories" | "cookie-settings";

export interface PolicySection {
  id: string;
  paragraphs: number;
  widget?: PolicyWidget;
}

export interface Policy {
  id: PolicyId;
  /** Last substantive change, YYYY-MM-DD. */
  updatedAt: string;
  sections: readonly PolicySection[];
}

export const POLICIES: Record<PolicyId, Policy> = {
  shipping: {
    id: "shipping",
    updatedAt: "2026-11-15",
    sections: [
      { id: "areas", paragraphs: 2 },
      { id: "options", paragraphs: 2, widget: "delivery-options" },
      { id: "processing", paragraphs: 2 },
      { id: "tracking", paragraphs: 1 },
      { id: "issues", paragraphs: 2 },
    ],
  },
  returns: {
    id: "returns",
    updatedAt: "2026-11-15",
    sections: [
      { id: "window", paragraphs: 2 },
      { id: "conditions", paragraphs: 2 },
      { id: "how", paragraphs: 2 },
      { id: "exchanges", paragraphs: 1 },
      { id: "refunds", paragraphs: 3 },
      { id: "faulty", paragraphs: 1 },
    ],
  },
  privacy: {
    id: "privacy",
    updatedAt: "2026-10-01",
    sections: [
      { id: "who", paragraphs: 1 },
      { id: "data", paragraphs: 2 },
      { id: "use", paragraphs: 2 },
      { id: "sharing", paragraphs: 1 },
      { id: "retention", paragraphs: 1 },
      { id: "rights", paragraphs: 2 },
      { id: "cookies", paragraphs: 1 },
    ],
  },
  terms: {
    id: "terms",
    updatedAt: "2026-10-01",
    sections: [
      { id: "contract", paragraphs: 2 },
      { id: "prices", paragraphs: 2 },
      { id: "payment", paragraphs: 2 },
      { id: "gift-cards", paragraphs: 1 },
      { id: "rewards", paragraphs: 1 },
      { id: "delivery", paragraphs: 1 },
      { id: "cancellations", paragraphs: 1 },
      { id: "liability", paragraphs: 1 },
      { id: "law", paragraphs: 1 },
    ],
  },
  cookies: {
    id: "cookies",
    updatedAt: "2026-12-01",
    sections: [
      { id: "what", paragraphs: 2 },
      { id: "categories", paragraphs: 1, widget: "consent-categories" },
      { id: "choices", paragraphs: 2, widget: "cookie-settings" },
      { id: "third-parties", paragraphs: 1 },
    ],
  },
};

/** Pages policy paragraphs link to as `<tag>text</tag>`. */
export const POLICY_LINKS = {
  returns: "/account/returns",
  orders: "/account/orders",
  orderStatus: "/order-status",
  stores: "/stores",
  contact: "/contact",
  help: "/help",
  privacy: "/account/privacy",
  cookies: "/policies/cookies",
  shipping: "/policies/shipping",
  returnsPolicy: "/policies/returns",
  privacyPolicy: "/policies/privacy",
  terms: "/policies/terms",
  giftCards: "/gift-cards",
  loyalty: "/account/loyalty",
} as const satisfies Record<string, string>;

/**
 * Delivery prices (USD) quoted by the policies. Checkout uses the same rules: standard delivery is
 * free from the free-delivery threshold, express has a flat price.
 */
export const DELIVERY_PRICES = { standard: 5.99, express: 12.99 } as const;

/** Placeholders the policy paragraphs use. */
export interface PolicyValues extends Record<string, string | number> {
  threshold: string;
  standard: string;
  express: string;
  days: number;
  years: number;
  email: string;
  phone: string;
}

export const isPolicyId = (value: unknown): value is PolicyId =>
  POLICY_IDS.includes(value as PolicyId);

export const policyKey = (policy: PolicyId, part: "title" | "description") =>
  `policies.${policy}.${part}` as MessageKey;

export const sectionKey = (policy: PolicyId, section: string, part: "title" | `p${number}`) =>
  `policies.${policy}.${section}.${part}` as MessageKey;

/** Anchor id of a section (`/policies/returns#returns-refunds`). */
export const sectionAnchor = (policy: PolicyId, section: string) => `${policy}-${section}`;

/** Every string key a policy needs, for the dictionary tests. */
export const policyMessageKeys = (policy: Policy): MessageKey[] => [
  policyKey(policy.id, "title"),
  policyKey(policy.id, "description"),
  ...policy.sections.flatMap((section) => [
    sectionKey(policy.id, section.id, "title"),
    ...Array.from({ length: section.paragraphs }, (_, index) =>
      sectionKey(policy.id, section.id, `p${index + 1}`)
    ),
  ]),
];
