import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  addInterval,
  cancel,
  changeInterval,
  daysUntil,
  pause,
  remindersDue,
  resume,
  skipNext,
} from "./subscription";
import {
  newSubscription,
  subscriptionActions,
  useCustomerSubscriptions,
  useSubscriptionStore,
  type NewSubscription,
} from "./store";

const NOW = new Date(2026, 11, 17, 10);
const input: NewSubscription = {
  customerId: "cus_1",
  productId: 119,
  variantId: null,
  title: "Body wash",
  variantLabel: null,
  thumbnail: "",
  category: "skin-care",
  quantity: 1,
  interval: "1m",
  unitPrice: 9.82,
  originOrderNumber: "ORD-1",
};

describe("subscription schedule", () => {
  it("adds intervals safely across month ends", () => {
    expect(addInterval("2026-12-17", "2w")).toBe("2026-12-31");
    expect(addInterval("2026-12-17", "1m")).toBe("2027-01-17");
    expect(addInterval("2027-01-31", "1m")).toBe("2027-02-28");
    expect(addInterval("2026-11-30", "3m")).toBe("2027-02-28");
    expect(addInterval("2026-12-17", "2m")).toBe("2027-02-17");
    expect(daysUntil("2026-12-20", NOW)).toBe(3);
    expect(daysUntil("2026-12-16", NOW)).toBe(-1);
  });

  it("skips, changes, pauses, resumes and cancels deliveries", () => {
    const subscription = newSubscription(input, NOW);
    expect(subscription).toMatchObject({ status: "active", nextDelivery: "2027-01-17" });
    const skipped = skipNext(subscription, NOW);
    expect([skipped.nextDelivery, skipped.skipped]).toEqual(["2027-02-17", 1]);
    const changed = changeInterval(skipped, "2w", NOW);
    expect(changed).toMatchObject({ interval: "2w", nextDelivery: "2026-12-31" });
    expect(changeInterval(changed, "2w", NOW)).toBe(changed);
    const paused = pause(changed, NOW);
    expect(paused.status).toBe("paused");
    expect(pause(paused, NOW)).toBe(paused);
    expect(resume(paused, NOW)).toMatchObject({ status: "active", nextDelivery: "2026-12-31" });
    const late = resume({ ...paused, nextDelivery: "2026-12-01" }, NOW);
    expect(late.nextDelivery).toBe("2026-12-31");
    expect(resume(subscription, NOW)).toBe(subscription);
    const cancelled = cancel(subscription, NOW);
    expect(cancelled.status).toBe("cancelled");
    expect(cancel(cancelled, NOW)).toBe(cancelled);
    expect(cancelled.events.map((event) => event.type)).toEqual(["created", "cancelled"]);
  });

  it("finds deliveries within three days that weren't reminded yet", () => {
    const soon = { ...newSubscription(input, NOW), nextDelivery: "2026-12-19" };
    const reminded = { ...soon, id: "x", remindedFor: "2026-12-19" };
    const later = { ...soon, id: "y", nextDelivery: "2027-01-10" };
    const paused = { ...soon, id: "z", status: "paused" as const };
    expect(remindersDue([soon, reminded, later, paused], NOW).map((item) => item.id)).toEqual([
      soon.id,
    ]);
  });
});

describe("subscription store", () => {
  it("creates subscriptions from an order and manages them", () => {
    const [created] = subscriptionActions.create([input, { ...input, customerId: "cus_2" }], NOW);
    subscriptionActions.create([], NOW);
    subscriptionActions.skip(created!.id);
    subscriptionActions.changeInterval(created!.id, "3m");
    subscriptionActions.pause(created!.id);
    subscriptionActions.resume(created!.id);
    subscriptionActions.markReminded(created!.id);
    const saved = useSubscriptionStore
      .getState()
      .subscriptions.find((item) => item.id === created!.id)!;
    expect(saved.interval).toBe("3m");
    expect(saved.remindedFor).toBe(saved.nextDelivery);
    const { result } = renderHook(() => ({
      mine: useCustomerSubscriptions("cus_1"),
      none: useCustomerSubscriptions(null),
    }));
    expect(result.current.mine).toHaveLength(1);
    expect(result.current.none).toEqual([]);
    expect(subscriptionActions.cancelForOrder("ORD-1")).toBe(2);
    expect(subscriptionActions.cancelForOrder("ORD-1")).toBe(0);
    useSubscriptionStore.getState().removeCustomer("cus_2");
    expect(useSubscriptionStore.getState().subscriptions).toHaveLength(1);
    useSubscriptionStore.getState().replaceAll([]);
  });
});
