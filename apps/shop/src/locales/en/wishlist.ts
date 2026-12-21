import type { Message } from "@nb/platform/i18n";

/** Wishlist page and sharing (owner: checkout). */
export default {
  "wishlist.title": "Wishlist",
  "wishlist.count": {
    zero: "Save what you love and come back to it any time.",
    one: "{count} saved item",
    other: "{count} saved items",
  },
  "wishlist.metaDescription": "Products you saved at Nuts & Bolts Shop.",
  "wishlist.emptyTitle": "Your wishlist is empty",
  "wishlist.emptyBody": "Tap the heart on any product to save it here, even without an account.",
  "wishlist.browse": "Browse products",
  "wishlist.priceDrop": "Price drop: was {price} when you saved it",
  "wishlist.priceDropBadge": "Price drop",
  "wishlist.savedOn": "Saved {date}",
  "wishlist.moveToCart": "Move to cart",
  "wishlist.moveNamed": "Move to cart: {name}",
  "wishlist.chooseNamed": "Choose options: {name}",
  "wishlist.moved": "Moved to your cart",
  "wishlist.clear": "Clear wishlist",
  "wishlist.clearTitle": "Clear your wishlist?",
  "wishlist.clearBody": {
    one: "{count} saved item will be removed.",
    other: "All {count} saved items will be removed.",
  },
  "wishlist.cleared": "Wishlist cleared",
  "wishlist.share": "Share wishlist",
  "wishlist.shareTitle": "Share your wishlist",
  "wishlist.shareBody":
    "Anyone with the link can see the products on your list. They can't change it.",
  "wishlist.shareLink": "Wishlist link",
  "wishlist.copy": "Copy link",
  "wishlist.copied": "Link copied",
  "wishlist.shareNative": "Share…",
  "wishlist.shareText": "My wishlist at Nuts & Bolts Shop",
  "wishlist.signInHint": "<login>Sign in</login> to keep your wishlist on all your devices.",

  "wishlist.options.title": "Choose options",
  "wishlist.options.description": "{name} comes in more than one colour or size.",
  "wishlist.options.color": "Colour",
  "wishlist.options.size": "Size",
  "wishlist.options.add": "Add to cart",
  "wishlist.options.soldOut": "This combination is sold out. Try another one.",
  "wishlist.options.choose": "Choose a colour and size.",

  "wishlist.shared.title": "A shared wishlist",
  "wishlist.shared.description": {
    one: "{count} product someone picked for you",
    other: "{count} products someone picked for you",
  },
  "wishlist.shared.empty": "This wishlist is empty, or the link is incomplete.",
  "wishlist.shared.addAll": "Add all to cart",
  "wishlist.shared.added": {
    one: "{count} item added to your cart",
    other: "{count} items added to your cart",
  },
  "wishlist.shared.saveAll": "Save all to my wishlist",
  "wishlist.shared.saved": "Saved to your wishlist",
} satisfies Record<`wishlist.${string}`, Message>;
