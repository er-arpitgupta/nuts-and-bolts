import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { APP_NAME } from "@nb/platform/config/env";
import type { AppNotification } from "./store";

/** Parameters holding USD amounts (stored as numbers, shown in the display currency). */
const MONEY_PARAMS = new Set(["total", "amount", "price", "previous", "balance", "refund"]);
/** Parameters holding ISO dates (shown in the user's locale). */
const DATE_PARAMS = new Set(["date"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

/**
 * Translated title and body of a stored notification. Notifications are stored without text, so
 * they follow the user's language and currency: numeric money parameters are formatted as money
 * and ISO dates as localised dates.
 */
export function useNotificationText() {
  const { t, formatMoney, formatDate } = useI18n();
  return (notification: AppNotification) => {
    const params = Object.fromEntries(
      Object.entries(notification.params).map(([key, value]) => [
        key,
        MONEY_PARAMS.has(key) && typeof value === "number"
          ? formatMoney(value)
          : DATE_PARAMS.has(key) && typeof value === "string" && ISO_DATE.test(value)
            ? formatDate(value)
            : value,
      ])
    );
    const values = { app: APP_NAME, ...params };
    return {
      title: t(`notifications.${notification.type}.title` as MessageKey, values),
      body: t(`notifications.${notification.type}.body` as MessageKey, values),
    };
  };
}
