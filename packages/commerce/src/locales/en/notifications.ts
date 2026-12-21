import type { Message } from "@nb/platform/i18n";

/** Notification bell and list. */
export default {
  "notifications.title": "Notifications",
  "notifications.open": {
    zero: "Notifications",
    one: "Notifications, {count} unread",
    other: "Notifications, {count} unread",
  },
  "notifications.empty": "You're all caught up",
  "notifications.markAllRead": "Mark all as read",
  "notifications.viewAll": "View all notifications",
} satisfies Record<`notifications.${string}`, Message>;
