import type { Message } from "@nb/platform/i18n";

/** Product comparison (owner: discovery). */
export default {
  "compare.description": {
    one: "Comparing {count} of up to {limit} products.",
    other: "Comparing {count} of up to {limit} products.",
  },
  "compare.addMore": "Add products",
  "compare.emptyTitle": "Nothing to compare yet",
  "compare.emptyBody": "Tick “Compare” on up to {count} products to see them side by side.",
  "compare.highlight": "Highlight differences",
  "compare.highlightHint": "Rows where the products differ are highlighted.",
  "compare.scrollHint": "Scroll sideways to see every product.",
  "compare.tableCaption": "Product comparison",
  "compare.feature": "Feature",
  "compare.remove": "Remove",
  "compare.removeNamed": "Remove {name} from the comparison",
  "compare.differs": "differs",
  "compare.row.price": "Price",
  "compare.row.rating": "Rating",
  "compare.row.discount": "Discount",
  "compare.row.brand": "Brand",
  "compare.row.category": "Category",
  "compare.row.availability": "Availability",
  "compare.row.colors": "Colours",
  "compare.row.sizes": "Sizes",
  "compare.row.returns": "Returns",
  "compare.row.warranty": "Warranty",
  "compare.row.dispatch": "Dispatch",
  "compare.row.subscribe": "Subscribe & save",
  "compare.row.weight": "Weight",
  "compare.row.dimensions": "Dimensions",
} satisfies Record<`compare.${string}`, Message>;
