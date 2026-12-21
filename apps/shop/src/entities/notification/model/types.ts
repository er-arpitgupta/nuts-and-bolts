import { notify as notifyAny } from "@nb/commerce/notification";

/** Notification kinds of the Shop (strings: `notifications.<type>.title|body`). */
export const NOTIFICATION_TYPES = [
  "welcome",
  "order_placed",
  "order_shipped",
  "order_out_for_delivery",
  "order_delivered",
  "order_ready_for_pickup",
  "order_cancelled",
  "return_requested",
  "return_approved",
  "return_rejected",
  "refund_issued",
  "back_in_stock",
  "price_drop",
  "review_published",
  "question_answered",
  "points_earned",
  "tier_upgraded",
  "referral_rewarded",
  "cart_reminder",
  "subscription_reminder",
  "gift_card_received",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Sends a Shop notification to customers (typed kinds; see the shared `notify`). */
export const notify = (
  customerIds: Array<string | null | undefined>,
  type: NotificationType,
  params?: Record<string, string | number>,
  link?: string | null,
  now?: Date
) => notifyAny(customerIds, type, params, link, now);
