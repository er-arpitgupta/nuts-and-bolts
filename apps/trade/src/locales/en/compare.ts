import type { Message } from "@nb/platform/i18n";

/** Product comparison page. */
export default {
  "compare.description": {
    one: "{count} of {limit} products side by side",
    other: "{count} of {limit} products side by side",
  },
  "compare.highlight": "Highlight differences",
  "compare.highlightHint":
    "Rows where the products differ are highlighted; identical rows are dimmed.",
  "compare.scrollHint": "Swipe sideways to see every product.",
  "compare.addMore": "Add products",
  "compare.removeNamed": "Remove {name} from comparison",
  "compare.emptyTitle": "Nothing to compare yet",
  "compare.emptyBody":
    "Tick “Compare” on up to {count} products to see their prices, specifications and terms side by side.",
  "compare.tableCaption": "Product comparison",
  "compare.feature": "Feature",
  "compare.differs": "differs",
  "compare.row.price": "Unit price",
  "compare.row.discount": "Best volume discount",
  "compare.upTo": {
    one: "{percent} off from {count} unit",
    other: "{percent} off from {count} units",
  },
} satisfies Record<`compare.${string}`, Message>;
