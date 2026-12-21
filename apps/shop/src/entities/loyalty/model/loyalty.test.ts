import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  LOYALTY_TIERS,
  REFERRAL_BONUS,
  WELCOME_BONUS,
  balanceOf,
  lifetimeOf,
  nextTierFor,
  orderPoints,
  pointsForPurchase,
  summarize,
  tierFor,
} from "./loyalty";
import {
  ledgerEntry,
  loyaltyActions,
  loyaltySummaryOf,
  useLoyalty,
  useLoyaltyStore,
} from "./store";

describe("loyalty rules", () => {
  it("assigns tiers by lifetime points and shows the way to the next one", () => {
    expect(LOYALTY_TIERS.map((tier) => tier.min)).toEqual([0, 500, 1500, 5000]);
    expect(tierFor(0).id).toBe("bronze");
    expect(tierFor(499).id).toBe("bronze");
    expect(tierFor(500).id).toBe("silver");
    expect(tierFor(1500).id).toBe("gold");
    expect(tierFor(9000).id).toBe("platinum");
    expect(nextTierFor(1420)).toEqual({
      tier: LOYALTY_TIERS[2],
      remaining: 80,
      percent: 92,
    });
    expect(nextTierFor(6000)).toBeNull();
  });

  it("earns one point per dollar, more on higher tiers", () => {
    expect(pointsForPurchase(40.99)).toBe(41);
    expect(pointsForPurchase(719.99, "silver")).toBe(720);
    expect(pointsForPurchase(100, "gold")).toBe(125);
    expect(pointsForPurchase(100, "platinum")).toBe(150);
    expect(pointsForPurchase(-5)).toBe(0);
  });

  it("keeps redemptions out of the lifetime total", () => {
    const entries = [
      ledgerEntry("c", "welcome", 200),
      ledgerEntry("c", "earn", 400, { orderNumber: "O1" }),
      ledgerEntry("c", "redeem", -150, { orderNumber: "O1" }),
      ledgerEntry("c", "refund", 50, { orderNumber: "O1" }),
    ];
    expect(balanceOf(entries)).toBe(500);
    expect(lifetimeOf(entries)).toBe(600);
    expect(summarize(entries)).toMatchObject({ balance: 500, lifetime: 600, tier: "silver" });
    expect(orderPoints(entries, "O1")).toEqual({ earned: 400, redeemed: 100 });
    expect(balanceOf([ledgerEntry("c", "redeem", -10)])).toBe(0);
  });
});

describe("loyalty ledger", () => {
  it("records orders, reports tier upgrades and reverses cancelled orders", () => {
    loyaltyActions.welcome("cus_1");
    const first = loyaltyActions.recordOrder("cus_1", {
      orderNumber: "O1",
      earned: 350,
      redeemed: 0,
    });
    expect(first).toEqual({ before: "bronze", after: "silver", upgraded: true });
    const spend = loyaltyActions.recordOrder("cus_1", {
      orderNumber: "O2",
      earned: 20,
      redeemed: 100,
    });
    expect(spend.upgraded).toBe(false);
    expect(loyaltySummaryOf("cus_1")).toMatchObject({ balance: 470, lifetime: 570 });
    expect(loyaltyActions.reverseOrder("cus_1", "O2")).toEqual({ earned: 20, redeemed: 100 });
    expect(loyaltyActions.reverseOrder("cus_1", "O2")).toEqual({ earned: 0, redeemed: 0 });
    expect(loyaltySummaryOf("cus_1")).toMatchObject({ balance: 550, lifetime: 550 });
    expect(WELCOME_BONUS).toBe(200);
  });

  it("pays a referral bonus once per friend", () => {
    const reward = loyaltyActions.referral("cus_ref", { id: "cus_friend", name: "Liam" });
    expect(reward).toMatchObject({ points: REFERRAL_BONUS, upgraded: false });
    expect(loyaltyActions.referral("cus_ref", { id: "cus_friend", name: "Liam" })).toBeNull();
    const { result } = renderHook(() => ({ mine: useLoyalty("cus_ref"), none: useLoyalty(null) }));
    expect(result.current.mine.balance).toBe(REFERRAL_BONUS);
    expect(result.current.mine.entries[0]!.note).toBe("Liam");
    expect(result.current.none.entries).toEqual([]);
    useLoyaltyStore.getState().removeCustomer("cus_ref");
    expect(loyaltySummaryOf("cus_ref").balance).toBe(0);
    useLoyaltyStore.getState().replaceAll([]);
  });
});
