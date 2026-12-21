import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { safeStorage, STORAGE_PREFIX } from "@nb/platform/lib/persisted-store";
import { toast } from "@nb/ui";
import { useCartStore } from "@/entities/cart";
import { getCurrentCustomer, useCurrentCustomer } from "@/entities/customer";
import { notify } from "@/entities/notification";
import { isAbandoned, sendSubscriptionReminders, watchStoreCredit } from "./reminders";

const NOTIFIED_KEY = `${STORAGE_PREFIX}cart-reminder`;
const SHOWN_KEY = `${STORAGE_PREFIX}cart-reminder-shown`;

/** The reminders' effects (see CartReminder); rendered once, shortly after start-up. */
export default function ReminderEffects() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const customerId = useCurrentCustomer()?.id ?? null;

  useEffect(() => {
    const { lines, updatedAt } = useCartStore.getState();
    if (!updatedAt || !isAbandoned(lines.length, updatedAt, Date.now())) return;
    let shown = false;
    try {
      shown = window.sessionStorage.getItem(SHOWN_KEY) === updatedAt;
      window.sessionStorage.setItem(SHOWN_KEY, updatedAt);
    } catch {
      /* no session storage: show it */
    }
    if (!shown)
      toast.info(t("notifications.cart_reminder.title"), {
        description: t("notifications.cart_reminder.body"),
        action: { label: t("cart.viewCart"), onClick: () => void navigate("/cart") },
        duration: 10_000,
      });
    const customer = getCurrentCustomer();
    const marker = customer ? `${customer.id}:${updatedAt}` : null;
    if (customer && marker && safeStorage.getItem(NOTIFIED_KEY) !== marker) {
      notify([customer.id], "cart_reminder", {}, "/cart");
      safeStorage.setItem(NOTIFIED_KEY, marker);
    }
    // Start-up only: later cart changes reset the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (customerId) sendSubscriptionReminders(customerId);
    return watchStoreCredit();
  }, [customerId]);

  return null;
}
