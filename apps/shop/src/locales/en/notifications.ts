import type { Message } from "@nb/platform/i18n";

/** Notification texts by type (`notifications.<type>.title|body`) (owner: foundation). */
export default {
  "notifications.emptyBody": "Order updates, back-in-stock alerts and rewards will show up here.",
  "notifications.welcome.title": "Welcome to Nuts & Bolts Shop",
  "notifications.welcome.body":
    "Your account is ready. Enjoy 10% off your first order with WELCOME10.",
  "notifications.order_placed.title": "Order {number} confirmed",
  "notifications.order_placed.body": "Thanks for your order! We'll let you know when it ships.",
  "notifications.order_shipped.title": "Order {number} is on its way",
  "notifications.order_shipped.body":
    "Your parcel has left our warehouse. Track it from your order page.",
  "notifications.order_out_for_delivery.title": "Order {number} arrives today",
  "notifications.order_out_for_delivery.body": "Your parcel is out for delivery.",
  "notifications.order_delivered.title": "Order {number} was delivered",
  "notifications.order_delivered.body":
    "We hope you love it. Tell others what you think with a review.",
  "notifications.order_ready_for_pickup.title": "Order {number} is ready to collect",
  "notifications.order_ready_for_pickup.body": "Pick it up at {store} with your order number.",
  "notifications.order_cancelled.title": "Order {number} was cancelled",
  "notifications.order_cancelled.body":
    "Any payment has been refunded to your original payment method.",
  "notifications.return_requested.title": "Return {number} received",
  "notifications.return_requested.body":
    "We'll review your return request within one business day.",
  "notifications.return_approved.title": "Return {number} approved",
  "notifications.return_approved.body":
    "Drop your parcel off or wait for the courier, then we'll refund you.",
  "notifications.return_rejected.title": "Return {number} declined",
  "notifications.return_rejected.body": "Open the return to see why, or contact us for help.",
  "notifications.refund_issued.title": "Refund of {amount} issued",
  "notifications.refund_issued.body": "It can take 3–5 business days to appear on your statement.",
  "notifications.back_in_stock.title": "{name} is back in stock",
  "notifications.back_in_stock.body": "Be quick: popular items sell out fast.",
  "notifications.price_drop.title": "Price drop on {name}",
  "notifications.price_drop.body": "It's now {price}, down from {previous}.",
  "notifications.review_published.title": "Your review is live",
  "notifications.review_published.body": "Thanks for reviewing {name}: it helps other shoppers.",
  "notifications.question_answered.title": "Your question was answered",
  "notifications.question_answered.body": "See the answer about {name}.",
  "notifications.points_earned.title": "You earned {points} points",
  "notifications.points_earned.body": "Points from order {number} are in your Rewards balance.",
  "notifications.tier_upgraded.title": "Welcome to {tier}",
  "notifications.tier_upgraded.body": "You unlocked new Rewards benefits.",
  "notifications.referral_rewarded.title": "Your friend joined",
  "notifications.referral_rewarded.body":
    "{name} placed their first order: {points} bonus points for you.",
  "notifications.cart_reminder.title": "Still thinking it over?",
  "notifications.cart_reminder.body": "The items in your cart are waiting for you.",
  "notifications.subscription_reminder.title": "Your next delivery ships soon",
  "notifications.subscription_reminder.body":
    "Your subscribe & save order ships on {date}. Skip or change it any time.",
  "notifications.gift_card_received.title": "You received a gift card",
  "notifications.gift_card_received.body": "{name} sent you a {amount} gift card.",
} satisfies Record<`notifications.${string}`, Message>;
