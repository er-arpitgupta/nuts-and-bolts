import type { Message } from "@nb/platform/i18n";

/** Affiliate and influencer landing pages (owner: content). */
export default {
  "affiliate.metaTitle": "A special offer from {partner}",
  "affiliate.metaDescription":
    "Use code {code} for {offer} at Nuts & Bolts Shop, with fast delivery and free returns.",
  "affiliate.eyebrow": "Exclusive for {partner} fans",
  "affiliate.headline": "{offer} with {partner}",
  "affiliate.body":
    "{partner} has a special offer for you. Use code {code} at checkout, or select Shop now and we'll add it to your cart.",
  "affiliate.offer.percent": "{value}% off",
  "affiliate.offer.amount": "{value} off",
  "affiliate.offer.free_shipping": "Free delivery",
  "affiliate.offer.bogo": "Buy one, get one {value}% off",
  "affiliate.offer.gift": "A free gift",
  "affiliate.scope.all": "On everything in the shop",
  "affiliate.scope.categories": "On {categories}",
  "affiliate.scope.products": "On selected products",
  "affiliate.minimum": "On orders of {amount} or more",
  "affiliate.firstOrder": "On your first order",
  "affiliate.ends": "Ends {date}",
  "affiliate.usesLeft": { one: "Only {count} use left", other: "Only {count} uses left" },
  "affiliate.codeLabel": "Your code",
  "affiliate.copy": "Copy code",
  "affiliate.copied": "Code copied",
  "affiliate.shopNow": "Shop now",
  "affiliate.applied": "{code} is in your cart",
  "affiliate.appliedBody": "The discount is applied at checkout.",
  "affiliate.terms":
    "One money-off code per order. Free-delivery codes and automatic offers can be combined with it.",
  "affiliate.featured": "Picked for you",
  "affiliate.invalid.title": "This link isn't valid",
  "affiliate.invalid.body":
    "We couldn't find the code {code}. It may have a typo, but there are plenty of deals today.",
  "affiliate.expired.title": "This offer has ended",
  "affiliate.expired.body":
    "The code {code} is no longer available, but there are plenty of deals today.",
  "affiliate.inactive.title": "This offer is paused",
  "affiliate.inactive.body":
    "The code {code} can't be used right now. Browse today's deals in the meantime.",
  "affiliate.notStarted.title": "This offer starts soon",
  "affiliate.notStarted.body": "The code {code} can be used from {date}. Come back then!",
  "affiliate.usedUp.title": "This offer has been fully claimed",
  "affiliate.usedUp.body":
    "Every use of the code {code} has been taken, but there are other deals today.",
  "affiliate.browseDeals": "See today's deals",
  "affiliate.referral.eyebrow": "You've been invited",
  "affiliate.referral.title": "{name} invited you to Nuts & Bolts Shop",
  "affiliate.referral.body":
    "Create an account and get {percent}% off your first order with code {code}. {name} earns bonus points when your first order ships.",
  "affiliate.referral.bodyNoOffer":
    "Create an account to earn Rewards points on every order. {name} earns bonus points when your first order ships.",
  "affiliate.referral.cta": "Create your account",
  "affiliate.referral.signIn": "I already have an account",
  "affiliate.referral.own.title": "This is your referral link",
  "affiliate.referral.own.body":
    "Share it with friends: they get a welcome discount, and you earn bonus points when their first order ships.",
  "affiliate.referral.copy": "Copy link",
  "affiliate.referral.copied": "Referral link copied",
  "affiliate.referral.rewards": "See my Rewards",
} satisfies Record<`affiliate.${string}`, Message>;
