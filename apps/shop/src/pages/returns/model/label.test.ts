import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useI18n } from "@nb/platform/i18n";
import { EMPTY_ADDRESS } from "@nb/commerce/account";
import type { Order, ReturnRequest } from "@/entities/order";
import { RETURNS_CENTRE, barcodeBars, returnItems, returnLabelHtml } from "./label";

const order = {
  number: "ORD-261217-0001",
  lines: [
    {
      productId: 85,
      variantId: "85:navy:M",
      title: "Plaid <Shirt>",
      variantLabel: "Navy / M",
      sku: "SKU-85",
      thumbnail: "shirt.webp",
      category: "mens-shirts",
      unitPrice: 30,
      compareAtPrice: null,
      quantity: 1,
      giftWrap: false,
      gift: false,
      subscription: null,
      preorderDate: null,
    },
  ],
  shippingAddress: { ...EMPTY_ADDRESS, id: "a1", name: "Emma Stone", line1: "1 Main St" },
  billingAddress: null,
} as unknown as Order;

const request: ReturnRequest = {
  id: "rma_1",
  number: "RMA-261217-0001",
  orderNumber: order.number,
  customerId: "cus_1",
  createdAt: "2026-12-17T12:00:00.000Z",
  lines: [
    { productId: 85, variantId: "85:navy:M", quantity: 1, reason: "too_small" },
    { productId: 7, variantId: null, quantity: 2, reason: "changed_mind" },
  ],
  comment: "",
  exchangeVariantId: null,
  refundMethod: "original",
  dropOff: "courier",
  status: "approved",
  refundAmount: null,
  events: [],
};

describe("return label", () => {
  it("draws the same barcode for the same return", () => {
    const bars = barcodeBars(request.number);
    expect(bars).toHaveLength(request.number.length * 3);
    expect(bars.every((width) => width >= 1 && width <= 3)).toBe(true);
    expect(barcodeBars(request.number)).toEqual(bars);
    expect(barcodeBars("RMA-261217-0002")).not.toEqual(bars);
  });

  it("names the returned items from the order", () => {
    expect(returnItems(request, order)).toEqual([
      {
        key: "85|85:navy:M",
        title: "Plaid <Shirt>",
        variantLabel: "Navy / M",
        thumbnail: "shirt.webp",
        productId: 85,
        quantity: 1,
        reason: "too_small",
      },
      expect.objectContaining({ title: "#7", variantLabel: null, quantity: 2 }),
    ]);
    expect(returnItems(request, null)[0]).toMatchObject({ title: "#85" });
  });

  it("prints sender, returns centre, items and instructions", () => {
    const text = renderHook(() => useI18n()).result.current;
    const html = returnLabelHtml(request, order, text);
    expect(html).toContain(request.number);
    expect(html).toContain(order.number);
    expect(html).toContain("Emma Stone");
    expect(html).toContain(RETURNS_CENTRE.line1);
    expect(html).toContain("Plaid &lt;Shirt&gt; (Navy / M)");
    expect(html).toContain(text.t("returns.label.courier"));
    expect(html).not.toContain("<Shirt>");
    const branch = returnLabelHtml({ ...request, dropOff: "branch" }, null, text);
    expect(branch).toContain(text.t("returns.label.instructionsBranch"));
    expect(branch).not.toContain(`<h2>${text.t("returns.label.from")}</h2>`);
  });
});
