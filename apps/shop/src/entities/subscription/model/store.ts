import { useShallow } from "zustand/react/shallow";
import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import type { SubscriptionInterval } from "@/entities/cart/model/cart";
import {
  addInterval,
  cancel,
  changeInterval,
  pause,
  resume,
  skipNext,
  today,
  type Subscription,
} from "./subscription";

interface SubscriptionState {
  subscriptions: Subscription[];
  replaceAll(subscriptions: Subscription[]): void;
  add(subscriptions: Subscription[]): void;
  update(id: string, updater: (subscription: Subscription) => Subscription): void;
  removeCustomer(customerId: string): void;
}

/** Subscribe & save deliveries of every customer (a stand-in for the subscription service). */
export const useSubscriptionStore = createPersistedStore<SubscriptionState>(
  { name: "subscriptions", partialize: ({ subscriptions }) => ({ subscriptions }) },
  (set) => ({
    subscriptions: [],
    replaceAll: (subscriptions) => set({ subscriptions }),
    add: (subscriptions) =>
      set((state) => ({ subscriptions: [...subscriptions, ...state.subscriptions] })),
    update: (id, updater) =>
      set((state) => ({
        subscriptions: state.subscriptions.map((subscription) =>
          subscription.id === id ? updater(subscription) : subscription
        ),
      })),
    removeCustomer: (customerId) =>
      set((state) => ({
        subscriptions: state.subscriptions.filter(
          (subscription) => subscription.customerId !== customerId
        ),
      })),
  })
);

export type NewSubscription = Pick<
  Subscription,
  | "customerId"
  | "productId"
  | "variantId"
  | "title"
  | "variantLabel"
  | "thumbnail"
  | "category"
  | "quantity"
  | "interval"
  | "unitPrice"
  | "originOrderNumber"
>;

/** A subscription started by an order: the first repeat delivery is one interval after it. */
export function newSubscription(input: NewSubscription, now: Date = new Date()): Subscription {
  return {
    ...input,
    id: createId("sub"),
    status: "active",
    nextDelivery: addInterval(today(now), input.interval),
    createdAt: now.toISOString(),
    skipped: 0,
    remindedFor: null,
    events: [{ type: "created", at: now.toISOString(), note: input.originOrderNumber }],
  };
}

const store = () => useSubscriptionStore.getState();

export const subscriptionActions = {
  create(inputs: NewSubscription[], now: Date = new Date()): Subscription[] {
    const created = inputs.map((input) => newSubscription(input, now));
    if (created.length) store().add(created);
    return created;
  },
  skip: (id: string) => store().update(id, (subscription) => skipNext(subscription)),
  changeInterval: (id: string, interval: SubscriptionInterval) =>
    store().update(id, (subscription) => changeInterval(subscription, interval)),
  pause: (id: string) => store().update(id, (subscription) => pause(subscription)),
  resume: (id: string) => store().update(id, (subscription) => resume(subscription)),
  cancel: (id: string) => store().update(id, (subscription) => cancel(subscription)),
  markReminded: (id: string) =>
    store().update(id, (subscription) => ({
      ...subscription,
      remindedFor: subscription.nextDelivery,
    })),
  /** Cancels the subscriptions an order started (the order was cancelled). Returns how many. */
  cancelForOrder(orderNumber: string): number {
    const affected = store().subscriptions.filter(
      (subscription) =>
        subscription.originOrderNumber === orderNumber && subscription.status !== "cancelled"
    );
    for (const subscription of affected) subscriptionActions.cancel(subscription.id);
    return affected.length;
  },
};

/** The customer's subscriptions, active first, then by next delivery (reactive). */
export function useCustomerSubscriptions(customerId: string | null | undefined) {
  const subscriptions = useSubscriptionStore(
    useShallow((state) =>
      customerId
        ? state.subscriptions.filter((subscription) => subscription.customerId === customerId)
        : []
    )
  );
  const rank = { active: 0, paused: 1, cancelled: 2 } as const;
  return [...subscriptions].sort(
    (a, b) => rank[a.status] - rank[b.status] || a.nextDelivery.localeCompare(b.nextDelivery)
  );
}
