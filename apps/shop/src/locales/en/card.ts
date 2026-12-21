import type { Message } from "@nb/platform/i18n";

/** Product card, prices and merchandising badges (owner: foundation). */
export default {
  "card.badge.sale": "Sale",
  "card.badge.new": "New",
  "card.badge.bestseller": "Best seller",
  "card.badge.limited": "Low stock",
  "card.badge.preorder": "Pre-order",
  "card.off": "{percent} off",
  "card.was": "Was {price}",
  "card.now": "Now {price}",
  "card.flash": "Flash deal",
  "card.colors": { one: "{count} colour", other: "{count} colours" },
  "card.addToCart": "Add to cart",
  "card.addNamed": "Add to cart: {name}",
  "card.added": "Added to your cart",
  "card.viewCart": "View cart",
  "card.chooseOptions": "Choose options",
  "card.preorder": "Pre-order",
  "card.soldOut": "Sold out",
  "card.maxReached": { one: "Limit of {count} per order", other: "Limit of {count} per order" },
  "card.wishlistAdd": "Save {name} to your wishlist",
  "card.wishlistRemove": "Remove {name} from your wishlist",
  "card.wishlistAdded": "Saved to your wishlist",
  "card.wishlistRemoved": "Removed from your wishlist",
  "card.viewWishlist": "View wishlist",
  "card.freeReturns": "Free returns",
} satisfies Record<`card.${string}`, Message>;
