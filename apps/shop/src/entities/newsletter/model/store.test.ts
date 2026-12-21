import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { subscriptionFor, useCurrentSubscription, useNewsletterStore } from "./store";

const NOW = new Date("2026-12-17T10:00:00.000Z");

describe("newsletter double opt-in", () => {
  it("keeps a subscription pending until it is confirmed", () => {
    const store = useNewsletterStore.getState();
    expect(store.subscribe("not-an-email")).toBe("invalid");
    expect(store.subscribe(" Ana@Example.com ", "footer", NOW)).toBe("pending");
    expect(useNewsletterStore.getState().currentEmail).toBe("ana@example.com");
    expect(
      subscriptionFor(useNewsletterStore.getState().subscriptions, "ANA@example.com")
    ).toMatchObject({ status: "pending", source: "footer", confirmedAt: null });

    expect(useNewsletterStore.getState().confirm("ana@example.com", NOW)).toBe(true);
    expect(useNewsletterStore.getState().confirm("ana@example.com", NOW)).toBe(true);
    expect(useNewsletterStore.getState().confirm("nobody@example.com")).toBe(false);
    const { result } = renderHook(() => useCurrentSubscription());
    expect(result.current).toMatchObject({ status: "confirmed", confirmedAt: NOW.toISOString() });
  });

  it("recognises confirmed addresses, forgets the device state and unsubscribes", () => {
    const store = useNewsletterStore.getState();
    store.subscribe("bo@example.com", "footer", NOW);
    store.confirm("bo@example.com", NOW);
    useNewsletterStore.getState().forget();
    expect(useNewsletterStore.getState().currentEmail).toBeNull();
    expect(useNewsletterStore.getState().subscribe("BO@example.com")).toBe("already_confirmed");
    expect(useNewsletterStore.getState().currentEmail).toBe("bo@example.com");

    useNewsletterStore.getState().subscribe("cy@example.com");
    useNewsletterStore.getState().unsubscribe("bo@example.com");
    expect(useNewsletterStore.getState().currentEmail).toBe("cy@example.com");
    useNewsletterStore.getState().unsubscribe("cy@example.com");
    expect(useNewsletterStore.getState().currentEmail).toBeNull();
    expect(useNewsletterStore.getState().subscriptions).toEqual([]);
    expect(subscriptionFor([], null)).toBeNull();
  });
});
