import type { Message } from "@nb/platform/i18n";

/** Deals, new arrivals and best sellers (owner: discovery). */
export default {
  "collections.rank": "#{rank}",
  "collections.countdown.endsIn": "Ends in",
  "collections.countdown.startsIn": "Starts in",
  "collections.countdown.ended": "Ended",
  "collections.countdown.days": { one: "{count} day", other: "{count} days" },
  "collections.countdown.hours": { one: "{count} hour", other: "{count} hours" },
  "collections.countdown.minutes": { one: "{count} minute", other: "{count} minutes" },
  "collections.countdown.lessThanMinute": "less than a minute",
  "collections.countdown.daysShort": "{count}d",
  "collections.flash.name": "{scope}: {percent} off",
  "collections.flash.selected": "Selected products",
  "collections.flash.title": "Flash deals",
  "collections.flash.description": "Extra savings for a few hours only, while stocks last.",
  "collections.flash.shop": "Shop the deal",
  "collections.flash.viewAll": "See all deals",
  "collections.flash.upcoming": "Coming up",
  "collections.flash.upcomingBody": "{name} starts soon. Check back to catch it.",
  "collections.flash.products": { one: "{count} product", other: "{count} products" },
  "collections.deals.title": "Deals",
  "collections.deals.description":
    "Today's markdowns and live flash sales, with the biggest savings first.",
  "collections.deals.metaDescription":
    "Shop today's deals: markdowns and limited-time flash sales on gadgets, fashion, beauty and home.",
  "collections.deals.all": "All deals",
  "collections.deals.saveUpTo": "Save up to {percent}",
  "collections.deals.emptyTitle": "No deals right now",
  "collections.deals.emptyBody":
    "New deals drop every week. Check back soon or browse our best sellers.",
  "collections.new.title": "New arrivals",
  "collections.new.description": "Released in the last {days} days, newest first.",
  "collections.new.metaDescription":
    "The newest gadgets, fashion, beauty and home products, just landed at Nuts & Bolts Shop.",
  "collections.new.emptyTitle": "Nothing new this month yet",
  "collections.new.emptyBody":
    "New products land every week. Browse the full range in the meantime.",
  "collections.bestsellers.title": "Best sellers",
  "collections.bestsellers.description":
    "Our {count} most popular products right now, ranked by what customers buy most.",
  "collections.bestsellers.metaDescription":
    "Shop our best sellers: the most popular gadgets, fashion, beauty and home products, ranked by sales.",
} satisfies Record<`collections.${string}`, Message>;
