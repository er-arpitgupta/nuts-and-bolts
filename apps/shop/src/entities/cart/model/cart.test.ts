import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import type { RawProduct } from "@nb/commerce/product";
import { demoPromotions } from "@/entities/promotion";
import { normalizeRetailProduct } from "@/entities/product/model/normalize";
import {
  SUBSCRIBE_DISCOUNT_PERCENT,
  addLine,
  cartUnitCount,
  hydrateCart,
  itemsSavings,
  itemsSubtotal,
  lineKey,
  maxQuantityFor,
  removeLine,
  setLineQuantity,
} from "./cart";
import { cartActions, useCartStore } from "./store";

const products = (catalog as { products: RawProduct[] }).products.map(normalizeRetailProduct);
const product = (id: number) => products.find((candidate) => candidate.id === id)!;
const byId = new Map(products.map((candidate) => [candidate.id, candidate]));
const NOW = Date.UTC(2026, 11, 17, 12);
const promotions = demoPromotions(NOW);

describe("cart lines", () => {
  const airpods = product(100);
  const shirt = product(85);
  const variant = shirt.variants.find((candidate) => candidate.stock > 1)!;

  it("merges identical choices and keeps different variants and subscriptions apart", () => {
    let lines = addLine([], airpods, { quantity: 1 });
    lines = addLine(lines, airpods, { quantity: 2 });
    lines = addLine(lines, airpods, { quantity: 1, subscription: "1m" });
    lines = addLine(lines, shirt, { variantId: variant.id });
    expect(lines.map((line) => [line.key, line.quantity])).toEqual([
      [lineKey(100, null, null), 3],
      [lineKey(100, null, "1m"), 1],
      [lineKey(85, variant.id, null), 1],
    ]);
    expect(cartUnitCount(lines)).toBe(5);
  });

  it("never exceeds the variant's stock or the per-order limit", () => {
    expect(maxQuantityFor(shirt, variant.id)).toBe(Math.min(10, variant.stock));
    expect(addLine([], shirt, { variantId: variant.id, quantity: 99 })[0]!.quantity).toBe(
      Math.min(10, variant.stock)
    );
    const car = products.find((candidate) => candidate.category === "vehicle")!;
    expect(maxQuantityFor(car, null)).toBe(1);
    expect(maxQuantityFor({ ...airpods, stock: 0, preorderDate: "2027-01-20" }, null)).toBe(10);
    expect(addLine([], { ...airpods, stock: 0 }, {})).toEqual([]);
  });

  it("sets, clamps and removes quantities", () => {
    const lines = addLine([], airpods, { quantity: 2 });
    const key = lines[0]!.key;
    expect(setLineQuantity(lines, key, 5, airpods)[0]!.quantity).toBe(5);
    expect(setLineQuantity(lines, key, 500, airpods)[0]!.quantity).toBe(10);
    expect(setLineQuantity(lines, key, 0, airpods)).toEqual([]);
    expect(setLineQuantity(lines, key, 3, null)[0]!.quantity).toBe(3);
    expect(setLineQuantity(lines, "missing", 3, airpods)).toEqual(lines);
    expect(removeLine(lines, key)).toEqual([]);
  });
});

describe("hydrateCart", () => {
  it("prices lines with flash sales and the subscribe & save discount", () => {
    const phone = product(124);
    const lines = [
      ...addLine([], phone, {}),
      ...addLine([], product(1), { subscription: "1m" }),
      { ...addLine([], product(85), {})[0]!, key: "x", variantId: "missing" },
      { ...addLine([], phone, {})[0]!, key: "y", productId: 99999 },
    ];
    const items = hydrateCart(lines, byId, promotions, NOW);
    expect(items).toHaveLength(3);
    const [flash, subscribed, unknownVariant] = items;
    expect(flash!.unitPrice).toBe(Math.round(phone.price * 0.8 * 100) / 100);
    expect(flash!.compareAtPrice).toBe(phone.compareAtPrice);
    expect(subscribed!.unitPrice).toBe(
      Math.round(product(1).price * (1 - SUBSCRIBE_DISCOUNT_PERCENT / 100) * 100) / 100
    );
    expect(unknownVariant!.available).toBe(false);
    expect(itemsSubtotal(items)).toBe(
      Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100
    );
    expect(itemsSavings(items)).toBeGreaterThan(0);
  });
});

describe("cart store", () => {
  it("adds, updates, removes and restores lines", () => {
    const airpods = product(100);
    cartActions.add(airpods, { quantity: 2 });
    const [line] = useCartStore.getState().lines;
    cartActions.setQuantity(line!.key, 3, airpods);
    expect(useCartStore.getState().lines[0]!.quantity).toBe(3);
    cartActions.toggleGiftWrap(line!.key);
    expect(useCartStore.getState().lines[0]!.giftWrap).toBe(true);
    const removed = useCartStore.getState().lines[0]!;
    cartActions.remove(line!.key);
    expect(useCartStore.getState().lines).toEqual([]);
    cartActions.restore(removed);
    cartActions.restore(removed);
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(useCartStore.getState().updatedAt).not.toBeNull();
  });

  it("saves lines for later and moves them back", () => {
    const airpods = product(100);
    cartActions.add(airpods, { quantity: 2 });
    const key = useCartStore.getState().lines[0]!.key;
    cartActions.saveForLater(key);
    cartActions.saveForLater("missing");
    expect(useCartStore.getState().lines).toEqual([]);
    expect(useCartStore.getState().saved).toHaveLength(1);
    cartActions.moveToCart(key, airpods);
    cartActions.moveToCart("missing", airpods);
    expect(useCartStore.getState().lines[0]!.quantity).toBe(2);
    cartActions.saveForLater(key);
    cartActions.removeSaved(key);
    expect(useCartStore.getState().saved).toEqual([]);
  });

  it("keeps entered codes normalised and unique, and clears everything", () => {
    cartActions.applyCode(" save 20 ");
    cartActions.applyCode("SAVE20");
    cartActions.applyCode("   ");
    expect(useCartStore.getState().codes).toEqual(["SAVE20"]);
    cartActions.removeCode("save20");
    expect(useCartStore.getState().codes).toEqual([]);
    cartActions.add(product(100));
    useCartStore.getState().setGiftCards(["GIFT-1"]);
    useCartStore.getState().setGiftMessage("Hi");
    cartActions.clear();
    const state = useCartStore.getState();
    expect([state.lines, state.giftCards, state.giftMessage]).toEqual([[], [], ""]);
  });
});
