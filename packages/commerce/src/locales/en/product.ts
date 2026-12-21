import type { Message } from "@nb/platform/i18n";

/** Product badges, durations and lead times. */
export default {
  "product.compare": "Compare",
  "product.compareAdd": "Add to compare",
  "product.compareRemove": "Remove from compare",
  "product.compareFull": "You can compare up to {count} products",
  "product.leadTime.overnight": "Ships overnight",
  "product.leadTime.1-2d": "Ships in 1–2 business days",
  "product.leadTime.3-5d": "Ships in 3–5 business days",
  "product.leadTime.1w": "Ships in 1 week",
  "product.leadTime.2w": "Ships in 2 weeks",
  "product.leadTime.1m": "Ships in about a month",
  "product.duration.none": "None",
  "product.duration.lifetime": "Lifetime",
  "product.duration.day": { one: "{count} day", other: "{count} days" },
  "product.duration.week": { one: "{count} week", other: "{count} weeks" },
  "product.duration.month": { one: "{count} month", other: "{count} months" },
  "product.duration.year": { one: "{count} year", other: "{count} years" },
  "product.noReturns": "Final sale",
  "product.returnWindow": "{duration} returns",
} satisfies Record<`product.${string}`, Message>;
