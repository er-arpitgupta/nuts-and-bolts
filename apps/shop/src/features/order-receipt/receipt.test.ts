import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useI18n } from "@nb/platform/i18n";
import { EMPTY_ADDRESS } from "@nb/commerce/account";
import { BRANCHES } from "@nb/commerce/location";
import type { Order } from "@/entities/order";
import { receiptHtml } from "./receipt";
import { receiptTotals } from "./totals-rows";

const order: Order = {
  id: "ord_1",
  number: "ORD-261217-0001",
  customerId: null,
  email: "alex@example.com",
  phone: "",
  createdAt: "2026-12-17T12:00:00.000Z",
  status: "confirmed",
  lines: [
    {
      productId: 118,
      variantId: null,
      title: 'Soap <b>"Leaves"</b> & Co',
      variantLabel: "Navy / M",
      sku: "SKU-118",
      thumbnail: "",
      category: "skin-care",
      unitPrice: 50,
      compareAtPrice: null,
      quantity: 2,
      giftWrap: true,
      gift: false,
      subscription: null,
      preorderDate: null,
    },
  ],
  totals: {
    subtotal: 100,
    discount: 10,
    shipping: 8.99,
    giftWrap: 4.99,
    tax: 7.43,
    giftCards: 5,
    points: 2,
    total: 103.41,
  },
  currency: "USD",
  shippingAddress: { ...EMPTY_ADDRESS, id: "a1", name: "Alex <Morgan>", line1: "350 5th Ave" },
  billingAddress: null,
  fulfilment: { method: "standard", slot: null, storeId: null, estimatedDelivery: null },
  payment: { method: "cod", detail: "Cash on delivery", instalments: 1, status: "pending" },
  promotions: [],
  giftMessage: "<img src=x onerror=alert(1)>",
  tracking: null,
  pointsEarned: 0,
  pointsRedeemed: 200,
  events: [],
};

const i18n = () => renderHook(() => useI18n()).result.current;

describe("receipt", () => {
  it("lists every charge and deduction, with the cash on delivery fee apart", () => {
    const text = i18n();
    const rows = receiptTotals(order, text);
    expect(rows.map((row) => row.label)).toEqual([
      text.t("orders.totals.subtotal"),
      text.t("orders.totals.discount"),
      text.t("orders.fulfilment.standard"),
      text.t("orders.totals.codFee"),
      text.t("orders.totals.giftWrap"),
      text.t("orders.totals.tax"),
      text.t("orders.totals.points"),
      text.t("orders.totals.giftCards"),
    ]);
    expect(rows.map((row) => row.value)).toEqual([
      "$100.00",
      "−$10.00",
      "$5.99",
      "$3.00",
      "$4.99",
      "$7.43",
      "−$2.00",
      "−$5.00",
    ]);
    const free = receiptTotals(
      {
        ...order,
        payment: { ...order.payment, method: "card" },
        totals: { ...order.totals, discount: 0, shipping: 0, giftWrap: 0, points: 0, giftCards: 0 },
      },
      text
    );
    expect(free.map((row) => row.value)).toEqual(["$100.00", text.t("common.free"), "$7.43"]);
  });

  it("is a standalone document with the customer's text escaped", () => {
    const html = receiptHtml(order, i18n(), {
      storeName: "Nuts & Bolts Shop",
      supportEmail: "help@example.com",
    });
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain("ORD-261217-0001");
    expect(html).toContain("Soap &lt;b&gt;&quot;Leaves&quot;&lt;/b&gt; &amp; Co");
    expect(html).toContain("Alex &lt;Morgan&gt;");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).not.toContain("<img");
    expect(html).toContain("Nuts &amp; Bolts Shop");
    expect(html).toContain("$103.41");
    expect(html).toContain("Cash on delivery");
  });

  it("shows the pick-up branch for click & collect orders", () => {
    const branch = BRANCHES[0]!;
    const html = receiptHtml(
      {
        ...order,
        shippingAddress: null,
        giftMessage: "",
        fulfilment: { ...order.fulfilment, method: "click_collect", storeId: branch.id },
      },
      i18n(),
      { storeName: "Shop", supportEmail: "help@example.com" }
    );
    expect(html).toContain(branch.name);
    expect(html).toContain(branch.line1);
  });
});
