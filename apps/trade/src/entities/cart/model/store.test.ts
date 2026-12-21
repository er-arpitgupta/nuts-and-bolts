import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildTiers } from "@/entities/product/model/pricing";
import type { Product } from "@/entities/product/model/types";
import { useSessionStore } from "@/entities/user/model/store";
import { useAccountsStore } from "@/entities/user/model/store";
import { newUserRecord } from "@/entities/user/api/auth";
import { cartActions, useCartCount, useCartStore } from "./store";

const product = {
  id: 7,
  price: 10,
  moq: 6,
  packSize: 3,
  stock: 50,
  tiers: buildTiers(10, 6, 3),
} as Product;
const lines = () => useCartStore.getState().carts.u1 ?? [];

describe("cart actions", () => {
  it("adds, updates, merges, removes and clears a user's cart", () => {
    cartActions.add("u1", product, 1);
    expect(lines()).toMatchObject([{ productId: 7, quantity: 6 }]);
    cartActions.setQuantity("u1", product, 10);
    expect(lines()[0]!.quantity).toBe(12);
    cartActions.merge(
      "u1",
      [
        { productId: 7, quantity: 3 },
        { productId: 999, quantity: 1 },
      ],
      [product]
    );
    expect(lines()).toHaveLength(1);
    expect(lines()[0]!.quantity).toBe(15);
    cartActions.merge("u1", [{ productId: 7, quantity: 6 }], [product], { replace: true });
    expect(lines()[0]!.quantity).toBe(6);
    cartActions.remove("u1", 7);
    expect(lines()).toEqual([]);
    cartActions.add("u1", product, 6);
    cartActions.clear("u1");
    expect(lines()).toEqual([]);
    expect(Object.keys(useCartStore.getState())).not.toContain("coupons");
  });

  it("replaces existing lines with quoted ones", () => {
    cartActions.add("u1", product, 6);
    cartActions.addQuoted("u1", [
      { productId: 7, quantity: 30, quote: { quoteId: "q", quoteNumber: "RFQ-1", unitPrice: 8 } },
    ]);
    expect(lines()).toMatchObject([{ productId: 7, quantity: 30, quote: { unitPrice: 8 } }]);
  });

  it("counts units for the signed-in user only", () => {
    useAccountsStore.setState({
      users: [newUserRecord({ id: "u1", name: "U", email: "u@x.test", companyId: "c" })],
      companies: [],
    });
    const { result } = renderHook(() => useCartCount());
    expect(result.current).toBe(0);
    act(() => {
      useSessionStore.getState().setSession({ userId: "u1", expiresAt: Date.now() + 1000 });
      cartActions.add("u1", product, 9);
    });
    expect(result.current).toBe(9);
  });
});
