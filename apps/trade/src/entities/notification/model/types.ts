import { notify as notifyAny } from "@nb/commerce/notification";

/** Notification kinds of the trade storefront (strings: `notifications.<type>.title|body`). */
export type NotificationType =
  | "welcome"
  | "order_placed"
  | "order_pending_approval"
  | "approval_requested"
  | "order_approved"
  | "order_rejected"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled"
  | "quote_requested"
  | "quote_responded"
  | "quote_accepted"
  | "quote_declined"
  | "invoice_issued"
  | "invoice_paid"
  | "application_submitted";

/** Sends a trade notification (typed kinds; see the shared `notify`). */
export const notify = (
  userIds: Array<string | null | undefined>,
  type: NotificationType,
  params?: Record<string, string | number>,
  link?: string | null,
  now?: Date
) => notifyAny(userIds, type, params, link, now);
