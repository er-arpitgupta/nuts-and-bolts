import type { Message } from "@nb/platform/i18n";

/** Home page: hero, category groups, product rails, benefits and the welcome banner. */
export default {
  "home.title": "Wholesale supplies for growing businesses",
  "home.metaDescription":
    "Order wholesale supplies with tiered volume pricing, net payment terms, approval workflows and fast delivery from eight branches.",

  "home.hero.eyebrow": "B2B wholesale · Net 30/60 terms",
  "home.hero.title": "Wholesale supplies, <em>priced for volume</em>",
  "home.hero.body":
    "Stock up on everything your business runs on. Save up to {percent} with volume tiers, buy on account and pick up from {branches} branches.",
  "home.hero.statProducts": "Products",
  "home.hero.statBranches": "Branches",
  "home.hero.statSavings": "Volume savings",
  "home.hero.cardTierTitle": "Volume pricing",
  "home.hero.cardTierBody": "Up to {percent} off per unit",
  "home.hero.cardShippingTitle": "Ships tomorrow",
  "home.hero.cardShippingBody": {
    one: "From {count} branch near you",
    other: "From {count} branches",
  },
  "home.hero.cardApprovalTitle": "Order approved",
  "home.hero.cardApprovalBody": "PO 4518 · Net 30",

  "home.categories.title": "Shop by category",
  "home.categories.description":
    "Supplies for every part of your business, from the kitchen to the office.",

  "home.deals.title": "Volume deals",
  "home.deals.description": "The deepest volume-tier savings on products that ship now.",
  "home.reorders.title": "Frequently re-ordered by your company",
  "home.reorders.description": "What {company} orders most often, ready to order again.",
  "home.reorders.history": "Order history",
  "home.popular.title": "Popular with trade buyers",
  "home.popular.description": "What our business customers order most, in stock and ready to ship.",
  "home.recent.description": "Pick up where you left off.",

  "home.benefits.title": "Why buy with us",
  "home.benefits.volumeTitle": "Volume pricing",
  "home.benefits.volumeBody":
    "Tiered discounts of up to {percent} on every product: the more you buy, the less you pay.",
  "home.benefits.termsTitle": "Net 30 / 60 terms",
  "home.benefits.termsBody": "Buy on account with a company credit line and pay by invoice.",
  "home.benefits.approvalsTitle": "Approval workflows",
  "home.benefits.approvalsBody":
    "Spending limits and approvers keep company purchasing under control.",
  "home.benefits.branchesTitle": { one: "{count} branch", other: "{count} branches" },
  "home.benefits.branchesBody": "Pick up locally or get fast delivery across North America.",

  "home.welcome.title": "Welcome back, {name}",
  "home.welcome.company": "Buying for {company}",
  "home.welcome.reorder": "Reorder",
  "home.welcome.lastOrder": "Last order {number} · {date}",
  "home.welcome.startOrder": "Start an order",
  "home.welcome.noOrders": "No orders yet",
  "home.welcome.lists": { zero: "No lists yet", one: "{count} list", other: "{count} lists" },
  "home.welcome.quotes": {
    zero: "No open quotes",
    one: "{count} open quote",
    other: "{count} open quotes",
  },
  "home.welcome.quickOrderHint": "Order by SKU or CSV",
  "home.guest.title": "Your prices, your terms",
} satisfies Record<`home.${string}`, Message>;
