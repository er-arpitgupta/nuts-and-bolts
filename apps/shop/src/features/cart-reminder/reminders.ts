import { getLanguage, useI18nStore } from "@nb/platform/i18n";
import { getCustomer } from "@/entities/customer";
import { giftCardActions, useGiftCardStore } from "@/entities/gift-card";
import { notify } from "@/entities/notification";
import { useOrdersStore } from "@/entities/order";
import { parseDay } from "@/entities/cart";
import { remindersDue, subscriptionActions, useSubscriptionStore } from "@/entities/subscription";

/**
 * Background reminders (loaded after start-up so they stay out of the initial bundle): the
 * abandoned-cart check, "your next delivery ships soon" for subscriptions, and store credit for
 * refunded returns.
 */

/** A cart left alone this long (24 hours) gets a reminder at start-up. */
const ABANDONED_AFTER_MS = 86_400_000;

/** Whether a cart with `lineCount` lines, last changed at `updatedAt`, counts as abandoned. */
export const isAbandoned = (lineCount: number, updatedAt: string, now: number) =>
  lineCount > 0 && now - Date.parse(updatedAt) >= ABANDONED_AFTER_MS;

/** Notifies the customer once about each subscription delivery within the next three days. */
export function sendSubscriptionReminders(customerId: string, now: Date = new Date()): number {
  const due = remindersDue(
    useSubscriptionStore.getState().subscriptions.filter((item) => item.customerId === customerId),
    now
  );
  const { locale } = getLanguage(useI18nStore.getState().language);
  const format = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  for (const subscription of due) {
    notify(
      [customerId],
      "subscription_reminder",
      { date: format.format(parseDay(subscription.nextDelivery)), name: subscription.title },
      "/account/subscriptions",
      now
    );
    subscriptionActions.markReminded(subscription.id);
  }
  return due.length;
}

/** Issues store credit (a gift card) for every refunded return that asked for it. Idempotent. */
export function syncStoreCredit(): number {
  let issued = 0;
  const cards = useGiftCardStore.getState().cards;
  for (const request of useOrdersStore.getState().returns) {
    if (request.status !== "refunded" || request.refundMethod !== "store_credit") continue;
    if (!request.customerId || request.refundAmount === null || request.refundAmount <= 0) continue;
    if (cards.some((card) => card.returnNumber === request.number)) continue;
    giftCardActions.issueStoreCredit({
      customerId: request.customerId,
      amount: request.refundAmount,
      returnNumber: request.number,
      name: getCustomer(request.customerId)?.name ?? "",
    });
    issued += 1;
  }
  return issued;
}

/** Keeps store credit in sync while the app runs (refunds can happen in the back office). */
export function watchStoreCredit(): () => void {
  syncStoreCredit();
  return useOrdersStore.subscribe((state, previous) => {
    if (state.returns !== previous.returns) syncStoreCredit();
  });
}
