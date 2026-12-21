import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import type { RawProduct } from "@nb/commerce/product";
import { BRANCHES } from "@nb/commerce/location";
import { demoPromotions } from "@/entities/promotion";
import { normalizeRetailProduct } from "@/entities/product/model/normalize";
import { addLine, hydrateCart } from "./cart";
import { priceCart, subscriptionSaving, totalsLines } from "./pricing";
import {
  DELIVERY_WINDOWS,
  FULFILMENT_METHODS,
  SHIPPING_METHODS,
  deliveryEstimate,
  dispatchDate,
  nextDayDates,
  parseDay,
  pickupReadyAt,
  shippingCost,
  shippingMethodOf,
} from "./shipping";
import {
  COD_FEE,
  GIFT_WRAP_FEE,
  TAX_RATE,
  computeTotals,
  deliveryParts,
  freeShippingProgress,
  pointsToMoney,
} from "./totals";

const products = (catalog as { products: RawProduct[] }).products.map(normalizeRetailProduct);
const product = (id: number) => products.find((candidate) => candidate.id === id)!;
const byId = new Map(products.map((candidate) => [candidate.id, candidate]));
const round2 = (value: number) => Math.round(value * 100) / 100;

describe("computeTotals", () => {
  it("matches the seeded orders: tax on the subtotal, free standard delivery from $75", () => {
    const small = computeTotals({ lines: [{ unitPrice: 16.19, quantity: 1, giftWrap: false }] });
    expect(small).toMatchObject({
      subtotal: 16.19,
      discount: 0,
      shipping: 5.99,
      tax: round2(16.19 * TAX_RATE),
      total: round2(16.19 + 5.99 + round2(16.19 * TAX_RATE)),
    });
    const large = computeTotals({
      lines: [
        { unitPrice: 27.99, quantity: 2, giftWrap: false },
        { unitPrice: 109.19, quantity: 1, giftWrap: true },
      ],
      freeShipping: true,
    });
    expect(large.shipping).toBe(0);
    expect(large.giftWrap).toBe(GIFT_WRAP_FEE);
    expect(large.tax).toBe(round2(165.17 * TAX_RATE));
    expect(large.total).toBe(round2(165.17 + GIFT_WRAP_FEE + round2(165.17 * TAX_RATE)));
    expect(large.breakdown).toMatchObject({ units: 3, wrappedLines: 1 });
  });

  it("taxes the merchandise after discounts and never discounts below zero", () => {
    const totals = computeTotals({
      lines: [{ unitPrice: 100, quantity: 2, giftWrap: false }],
      discount: 20,
      method: "express",
    });
    expect(totals.discount).toBe(20);
    expect(totals.tax).toBe(round2(180 * TAX_RATE));
    expect(totals.shipping).toBe(12.99);
    expect(
      computeTotals({ lines: [{ unitPrice: 5, quantity: 1, giftWrap: false }], discount: 50 })
        .discount
    ).toBe(5);
    expect(computeTotals({ lines: [] })).toMatchObject({ shipping: 0, total: 0 });
  });

  it("adds the cash-on-delivery fee to delivery orders only", () => {
    const lines = [{ unitPrice: 30, quantity: 1, giftWrap: false }];
    const cod = computeTotals({ lines, cashOnDelivery: true });
    expect(cod.shipping).toBe(round2(5.99 + COD_FEE));
    expect(cod.breakdown).toMatchObject({ delivery: 5.99, codFee: COD_FEE });
    expect(
      computeTotals({ lines, cashOnDelivery: true, method: "click_collect" }).breakdown.codFee
    ).toBe(0);
    expect(deliveryParts(cod, true)).toEqual({ delivery: 5.99, codFee: COD_FEE });
    expect(deliveryParts({ shipping: 5.99 }, false)).toEqual({ delivery: 5.99, codFee: 0 });
  });

  it("redeems points (at most half the order) before gift cards", () => {
    const lines = [{ unitPrice: 100, quantity: 1, giftWrap: false }];
    const grand = round2(100 + 100 * TAX_RATE);
    const capped = computeTotals({
      lines,
      freeShipping: true,
      points: 99_999,
      pointsBalance: 99_999,
    });
    expect(capped.breakdown.maxPoints).toBe(Math.floor(grand * 100 * 0.5));
    expect(capped.points).toBe(pointsToMoney(capped.breakdown.maxPoints));
    const byBalance = computeTotals({ lines, freeShipping: true, points: 500, pointsBalance: 300 });
    expect(byBalance.points).toBe(3);
    expect(byBalance.breakdown.pointsRedeemed).toBe(300);

    const withCards = computeTotals({
      lines,
      freeShipping: true,
      points: 1000,
      pointsBalance: 1000,
      giftCards: [
        { code: "A", balance: 50 },
        { code: "B", balance: 100 },
      ],
    });
    expect(withCards.points).toBe(10);
    expect(withCards.breakdown.giftCards).toEqual([
      { code: "A", amount: 50, remaining: 0 },
      { code: "B", amount: round2(grand - 10 - 50), remaining: round2(100 - (grand - 60)) },
    ]);
    expect(withCards.total).toBe(0);
    expect(withCards.giftCards).toBe(round2(grand - 10));
    expect(pointsToMoney(-5)).toBe(0);
  });

  it("reports progress towards free delivery", () => {
    expect(freeShippingProgress(50, 75)).toEqual({
      threshold: 75,
      remaining: 25,
      reached: false,
      percent: 67,
    });
    expect(freeShippingProgress(80, 75)).toMatchObject({
      remaining: 0,
      reached: true,
      percent: 100,
    });
    expect(freeShippingProgress(80, null)).toBeNull();
  });
});

describe("shipping", () => {
  // Wednesday 16 December 2026, 10:00 local time.
  const wednesday = new Date(2026, 11, 16, 10, 0);

  it("prices methods and makes only standard delivery free", () => {
    expect(SHIPPING_METHODS.map((method) => method.id)).toEqual(FULFILMENT_METHODS);
    expect(FULFILMENT_METHODS).toEqual(["standard", "express", "next_day", "click_collect"]);
    expect(shippingCost("standard", true)).toBe(0);
    expect(shippingCost("standard", false)).toBe(5.99);
    expect(shippingCost("express", true)).toBe(12.99);
    expect(shippingCost("next_day", false)).toBe(19.99);
    expect(shippingCost("click_collect", false)).toBe(0);
    expect(shippingMethodOf("bogus" as never).id).toBe("standard");
  });

  it("dispatches the same business day before the cut-off, later otherwise", () => {
    expect(dispatchDate(wednesday).getDate()).toBe(16);
    expect(dispatchDate(new Date(2026, 11, 16, 15)).getDate()).toBe(17);
    expect(dispatchDate(new Date(2026, 11, 19, 9)).getDate()).toBe(21);
    expect(dispatchDate(wednesday, "2027-01-20T00:00:00.000Z").getMonth()).toBe(0);
    expect(dispatchDate(wednesday, "2020-01-01T00:00:00.000Z").getDate()).toBe(16);
  });

  it("estimates delivery windows in business days, or the chosen slot", () => {
    const standard = deliveryEstimate("standard", wednesday);
    expect([standard.from.getDate(), standard.to.getDate()]).toEqual([21, 23]);
    const express = deliveryEstimate("express", wednesday);
    expect([express.from.getDate(), express.to.getDate()]).toEqual([17, 18]);
    const slot = deliveryEstimate("next_day", wednesday, {
      slot: { date: "2026-12-19", window: DELIVERY_WINDOWS[0] },
    });
    expect(slot.from.getDate()).toBe(19);
    expect(deliveryEstimate("next_day", wednesday).from.getDate()).toBe(17);
  });

  it("offers next-day dates without Sundays", () => {
    const dates = nextDayDates(new Date(2026, 11, 18, 10));
    expect(dates).toEqual(["2026-12-19", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24"]);
    expect(parseDay("2026-12-19").getDay()).toBe(6);
  });

  it("knows when a click & collect order is ready", () => {
    const branch = BRANCHES[0]!;
    const ready = pickupReadyAt(branch, wednesday);
    expect([ready.getDate(), ready.getHours()]).toEqual([16, 12]);
    const late = pickupReadyAt(branch, new Date(2026, 11, 16, 16));
    expect([late.getDate(), late.getHours()]).toEqual([17, 9]);
    const sunday = pickupReadyAt(branch, new Date(2026, 11, 20, 9));
    expect([sunday.getDay(), sunday.getHours()]).toEqual([1, 9]);
    const transfer = pickupReadyAt(branch, wednesday, { transfer: true });
    expect(transfer.getDate()).toBe(18);
    const closed = pickupReadyAt({ hours: [null, null, null, null, null, null, null] }, wednesday);
    expect(closed.getTime()).toBeGreaterThan(wednesday.getTime());
  });
});

describe("priceCart", () => {
  const now = Date.UTC(2026, 11, 17, 12);
  const promotions = demoPromotions(now);

  it("leaves sold-out lines out and adds the free gift over $250", () => {
    const lines = [
      ...addLine([], product(124), { quantity: 1 }),
      { ...addLine([], product(85), {})[0]!, key: "gone", variantId: "85:missing:M" },
    ];
    const items = hydrateCart(lines, byId, promotions, now);
    const priced = priceCart({
      items,
      codes: ["SAVE20", "NOPE"],
      promotions,
      byId,
      now,
      isFirstOrder: false,
    });
    expect(priced.available).toHaveLength(1);
    expect(priced.unavailable).toHaveLength(1);
    expect(priced.gifts.map((gift) => gift.id)).toEqual([118]);
    expect(priced.promotions.discount).toBe(20);
    expect(priced.promotions.freeShipping).toBe(true);
    expect(priced.promotions.rejected).toEqual([{ code: "NOPE", problem: "unknown" }]);
    expect(priced.subtotal).toBe(priced.available[0]!.lineTotal);
    expect(totalsLines(priced.available)).toEqual([
      { unitPrice: priced.available[0]!.unitPrice, quantity: 1, giftWrap: false },
    ]);
  });

  it("shows the subscribe & save saving per delivery", () => {
    const lines = addLine([], product(119), { quantity: 2, subscription: "1m" });
    const [item] = hydrateCart(lines, byId, promotions, now);
    expect(subscriptionSaving(item!, promotions, now)).toBe(
      round2((product(119).price - item!.unitPrice) * 2)
    );
    const [once] = hydrateCart(addLine([], product(119), {}), byId, promotions, now);
    expect(subscriptionSaving(once!, promotions, now)).toBe(0);
  });
});
