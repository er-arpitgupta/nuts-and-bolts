import { toDateInputValue } from "@nb/platform/lib/date";
import type { SubscriptionInterval } from "@/entities/cart/model/cart";

/** Subscribe & save (pure): repeat deliveries of a product, with skip, pause and interval changes. */

export type SubscriptionStatus = "active" | "paused" | "cancelled";

export type SubscriptionEventType =
  "created" | "skipped" | "interval_changed" | "paused" | "resumed" | "cancelled";

export interface Subscription {
  id: string;
  customerId: string;
  productId: number;
  variantId: string | null;
  title: string;
  variantLabel: string | null;
  thumbnail: string;
  category: string;
  quantity: number;
  interval: SubscriptionInterval;
  /** Unit price with the subscribe & save discount, as last charged. */
  unitPrice: number;
  status: SubscriptionStatus;
  /** yyyy-mm-dd of the next delivery. */
  nextDelivery: string;
  /** Order that started the subscription. */
  originOrderNumber: string;
  createdAt: string;
  skipped: number;
  /** Delivery date the "ships soon" reminder was sent for (one reminder per delivery). */
  remindedFor: string | null;
  events: Array<{ type: SubscriptionEventType; at: string; note?: string }>;
}

/** Days before a delivery when the customer is reminded. */
export const REMINDER_DAYS = 3;

const DAY = 86_400_000;

function parseDay(value: string): Date {
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

/** The delivery after `day`: two weeks, or one to three calendar months later (end-of-month safe). */
export function addInterval(day: string, interval: SubscriptionInterval): string {
  const date = parseDay(day);
  if (interval === "2w") {
    date.setDate(date.getDate() + 14);
    return toDateInputValue(date);
  }
  const months = Number(interval[0]);
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return toDateInputValue(target);
}

export const today = (now: Date = new Date()) => toDateInputValue(now);

/** Whole days from `now`'s date to a yyyy-mm-dd day (negative when it has passed). */
export const daysUntil = (day: string, now: Date = new Date()) =>
  Math.round((parseDay(day).getTime() - parseDay(today(now)).getTime()) / DAY);

const event = (type: SubscriptionEventType, now: Date, note?: string) => ({
  type,
  at: now.toISOString(),
  ...(note ? { note } : {}),
});

/** Moves the next delivery one interval later. */
export const skipNext = (subscription: Subscription, now: Date = new Date()): Subscription => ({
  ...subscription,
  nextDelivery: addInterval(subscription.nextDelivery, subscription.interval),
  skipped: subscription.skipped + 1,
  events: [...subscription.events, event("skipped", now, subscription.nextDelivery)],
});

/** New rhythm; the next delivery is one new interval from today. */
export function changeInterval(
  subscription: Subscription,
  interval: SubscriptionInterval,
  now: Date = new Date()
): Subscription {
  if (interval === subscription.interval) return subscription;
  return {
    ...subscription,
    interval,
    nextDelivery: addInterval(today(now), interval),
    events: [...subscription.events, event("interval_changed", now, interval)],
  };
}

export const pause = (subscription: Subscription, now: Date = new Date()): Subscription =>
  subscription.status !== "active"
    ? subscription
    : { ...subscription, status: "paused", events: [...subscription.events, event("paused", now)] };

/** Resumes deliveries; a delivery date that passed while paused moves one interval from today. */
export function resume(subscription: Subscription, now: Date = new Date()): Subscription {
  if (subscription.status !== "paused") return subscription;
  const nextDelivery =
    daysUntil(subscription.nextDelivery, now) > 0
      ? subscription.nextDelivery
      : addInterval(today(now), subscription.interval);
  return {
    ...subscription,
    status: "active",
    nextDelivery,
    events: [...subscription.events, event("resumed", now)],
  };
}

export const cancel = (subscription: Subscription, now: Date = new Date()): Subscription =>
  subscription.status === "cancelled"
    ? subscription
    : {
        ...subscription,
        status: "cancelled",
        events: [...subscription.events, event("cancelled", now)],
      };

/** Active subscriptions whose next delivery is within REMINDER_DAYS and not reminded yet. */
export const remindersDue = (subscriptions: readonly Subscription[], now: Date = new Date()) =>
  subscriptions.filter((subscription) => {
    if (subscription.status !== "active") return false;
    const days = daysUntil(subscription.nextDelivery, now);
    return (
      days >= 0 && days <= REMINDER_DAYS && subscription.remindedFor !== subscription.nextDelivery
    );
  });
