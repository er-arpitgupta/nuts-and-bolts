import { beforeEach, describe, expect, it } from "vitest";
import { buildTiers } from "@/entities/product/model/pricing";
import type { Product } from "@/entities/product/model/types";
import { computeTotals, hydrateCart } from "@/entities/cart/model/cart";
import { useCartStore } from "@/entities/cart/model/store";
import { invoiceStatus, useInvoiceStore } from "@/entities/invoice/model/invoice";
import { useNotificationStore } from "@/entities/notification";
import { newUserRecord } from "@/entities/user/api/auth";
import { useAccountsStore } from "@/entities/user/model/store";
import type { Address, Company, User } from "@/entities/user/model/types";
import { acceptQuote, requestQuote, respondToQuote } from "@/entities/quote/api/workflow";
import { quoteStatus } from "@/entities/quote/model/quote";
import {
  approveOrder,
  cancelOrder,
  markDelivered,
  markShipped,
  placeOrder,
  rejectOrder,
  type PlaceOrderInput,
} from "./workflow";
import { availableCredit } from "../model/credit";
import {
  canApproveOrder,
  canCancelOrder,
  canViewOrder,
  ordersInScope,
  ordersToCsv,
} from "../model/rules";
import { useOrderStore } from "../model/store";

const product: Product = {
  id: 1,
  title: "Drill",
  slug: "drill",
  sku: "DRL-1",
  brand: "Acme",
  description: "",
  category: "tools",
  price: 100,
  stock: 5,
  availability: "low_stock",
  moq: 1,
  packSize: 1,
  tiers: buildTiers(100, 1, 1),
  thumbnail: "",
  images: [],
  tags: [],
  weightKg: null,
  dimensionsCm: null,
  warranty: { kind: "none" },
  returnWindow: { kind: "none" },
  leadTime: "3-5d",
  barcode: null,
  createdAt: "2025-01-01T00:00:00.000Z",
};

const address: Address = {
  id: "a1",
  label: "",
  name: "Dock",
  company: "",
  line1: "1 Main St",
  line2: "",
  city: "Austin",
  region: "TX",
  postalCode: "73301",
  country: "US",
  phone: "",
};

const company: Company = {
  id: "co",
  name: "Acme",
  taxId: "",
  paymentTerms: "NET30",
  creditLimit: 2000,
  poRequired: true,
  taxExempt: false,
  accountManager: { name: "", email: "", phone: "" },
  createdAt: "",
};

let buyer: User;
let approver: User;
let operator: User;

function input(quantity: number, overrides: Partial<PlaceOrderInput> = {}): PlaceOrderInput {
  const items = hydrateCart([{ productId: 1, quantity, addedAt: "" }], new Map([[1, product]]));
  return {
    user: buyer,
    company,
    items,
    totals: computeTotals(items),
    shippingMethod: "standard",
    shippingAddress: address,
    billingAddress: address,
    pickupBranchId: null,
    requestedDeliveryDate: null,
    paymentMethod: "account",
    poNumber: "PO-1",
    notes: "",
    ...overrides,
  };
}

beforeEach(() => {
  buyer = newUserRecord({
    id: "buyer",
    name: "Bea Buyer",
    email: "bea@acme.test",
    companyId: "co",
    role: "buyer",
    orderLimit: 500,
  });
  approver = newUserRecord({
    id: "approver",
    name: "Al Approver",
    email: "al@acme.test",
    companyId: "co",
    role: "approver",
  });
  operator = newUserRecord({
    id: "op",
    name: "Op",
    email: "op@store.test",
    companyId: "store",
    role: "admin",
    isSuperAdmin: true,
  });
  useAccountsStore.setState({ users: [buyer, approver, operator], companies: [company] });
});

describe("placeOrder", () => {
  it("validates PO number, addresses and payment terms", async () => {
    expect(await placeOrder(input(1, { poNumber: " " }))).toEqual({
      ok: false,
      error: "checkout.errors.poRequired",
    });
    expect(await placeOrder(input(1, { shippingAddress: null }))).toEqual({
      ok: false,
      error: "checkout.errors.shippingAddress",
    });
    expect(
      await placeOrder(input(1, { company: { ...company, paymentTerms: "PREPAID" } }))
    ).toEqual({ ok: false, error: "checkout.errors.noTerms" });
  });

  it("refuses on-account orders above the available credit, but accepts card payment", async () => {
    expect(await placeOrder(input(30))).toEqual({
      ok: false,
      error: "checkout.errors.creditLimit",
    });
    const result = await placeOrder(
      input(30, { paymentMethod: "card", user: { ...buyer, orderLimit: null } })
    );
    expect(result.ok).toBe(true);
  });

  it("processes an order within the spending limit and issues an open invoice on terms", async () => {
    const result = await placeOrder(input(2));
    if (!result.ok) throw new Error(result.error);
    expect(result.order.status).toBe("processing");
    expect(result.order.lines[0]).toMatchObject({ backordered: 0, unitPrice: 100 });
    const invoice = useInvoiceStore.getState().invoices[0]!;
    expect(invoice).toMatchObject({
      orderId: result.order.id,
      paymentTerms: "NET30",
      paidAt: null,
    });
    expect(invoiceStatus(invoice)).toBe("open");
    expect(useNotificationStore.getState().notifications.map((item) => item.type)).toEqual(
      expect.arrayContaining(["order_placed", "invoice_issued"])
    );
  });

  it("routes orders above the buyer's limit to approvers and reserves credit", async () => {
    const result = await placeOrder(input(8));
    if (!result.ok) throw new Error(result.error);
    expect(result.order.status).toBe("pending_approval");
    expect(result.order.invoiceId).toBeNull();
    const notified = useNotificationStore
      .getState()
      .notifications.filter((item) => item.type === "approval_requested");
    expect(notified.map((item) => item.userId)).toEqual(["approver"]);
    const credit = availableCredit(
      company,
      useInvoiceStore.getState().invoices,
      useOrderStore.getState().orders
    );
    expect(credit.reserved).toBe(result.order.totals.total);
  });
});

describe("approval workflow", () => {
  it("lets an approver (not the buyer) approve; approval issues the invoice", async () => {
    const placed = await placeOrder(input(8));
    if (!placed.ok) throw new Error(placed.error);
    expect(canApproveOrder(placed.order, buyer)).toBe(false);
    expect((await approveOrder(buyer, placed.order.id)).ok).toBe(false);
    const approved = await approveOrder(approver, placed.order.id, "OK");
    if (!approved.ok) throw new Error(approved.error);
    expect(approved.order).toMatchObject({
      status: "processing",
      approval: { decidedBy: "Al Approver", comment: "OK" },
    });
    expect(approved.order.invoiceId).toBeTruthy();
  });

  it("requires a reason to reject", async () => {
    const placed = await placeOrder(input(8));
    if (!placed.ok) throw new Error(placed.error);
    expect(await rejectOrder(approver, placed.order.id, "  ")).toEqual({
      ok: false,
      error: "approvals.errors.reasonRequired",
    });
    const rejected = await rejectOrder(approver, placed.order.id, "Over budget");
    expect(rejected.ok && rejected.order.status).toBe("rejected");
  });
});

describe("fulfilment and cancellation", () => {
  it("voids the open invoice when an order is cancelled, and blocks cancelling shipped orders", async () => {
    const placed = await placeOrder(input(2));
    if (!placed.ok) throw new Error(placed.error);
    expect(canCancelOrder(placed.order, buyer)).toBe(true);
    const cancelled = await cancelOrder(buyer, placed.order.id, "Duplicate");
    expect(cancelled.ok && cancelled.order.status).toBe("cancelled");
    expect(invoiceStatus(useInvoiceStore.getState().invoices[0]!)).toBe("void");

    const second = await placeOrder(input(1));
    if (!second.ok) throw new Error(second.error);
    expect((await markShipped(buyer, second.order.id, { carrier: "UPS", number: "1Z" })).ok).toBe(
      false
    );
    expect(
      (await markShipped(operator, second.order.id, { carrier: "UPS", number: "1Z" })).ok
    ).toBe(true);
    expect(await cancelOrder(buyer, second.order.id)).toEqual({
      ok: false,
      error: "orders.errors.cannotCancel",
    });
    const delivered = await markDelivered(operator, second.order.id);
    expect(delivered.ok && delivered.order.status).toBe("delivered");
  });
});

describe("order visibility and export", () => {
  it("scopes orders by owner, company and role", async () => {
    const placed = await placeOrder(input(1));
    if (!placed.ok) throw new Error(placed.error);
    const outsider = newUserRecord({ name: "X", email: "x@other.test", companyId: "other" });
    expect(canViewOrder(placed.order, approver)).toBe(true);
    expect(canViewOrder(placed.order, outsider)).toBe(false);
    expect(ordersInScope(useOrderStore.getState().orders, approver, "mine")).toHaveLength(0);
    expect(ordersInScope(useOrderStore.getState().orders, approver, "company")).toHaveLength(1);
    expect(ordersInScope(useOrderStore.getState().orders, operator, "all")).toHaveLength(1);
  });

  it("exports CSV with translated headers and neutralised formulas", async () => {
    const placed = await placeOrder(input(1, { poNumber: "=HYPERLINK(1)" }));
    if (!placed.ok) throw new Error(placed.error);
    const csv = ordersToCsv(
      useOrderStore.getState().orders,
      ["N", "D", "S", "B", "PO", "U", "T"],
      (status) => status.toUpperCase()
    );
    expect(csv.split("\n")[0]).toBe("N,D,S,B,PO,U,T");
    expect(csv).toContain("'=HYPERLINK(1)");
    expect(csv).toContain("PROCESSING");
  });
});

describe("quote workflow", () => {
  it("goes from request to seller pricing to a locked cart line", async () => {
    const requested = await requestQuote(
      buyer,
      [{ product, quantity: 20, targetUnitPrice: 80 }],
      "Bulk please"
    );
    if (!requested.ok) throw new Error(requested.error);
    expect(
      useNotificationStore
        .getState()
        .notifications.some((item) => item.type === "quote_requested" && item.userId === "op")
    ).toBe(true);

    expect((await respondToQuote(buyer, requested.quote.id, { 1: 82 }, "")).ok).toBe(false);
    expect(await respondToQuote(operator, requested.quote.id, {}, "")).toEqual({
      ok: false,
      error: "quotes.errors.pricesRequired",
    });
    const quoted = await respondToQuote(operator, requested.quote.id, { 1: 82.5 }, "Deal", 10);
    if (!quoted.ok) throw new Error(quoted.error);
    expect(quoteStatus(quoted.quote)).toBe("quoted");
    expect(quoteStatus(quoted.quote, new Date(Date.now() + 11 * 86400000))).toBe("expired");

    const accepted = await acceptQuote(buyer, requested.quote.id);
    expect(accepted.ok && accepted.quote.status).toBe("accepted");
    expect(useCartStore.getState().carts.buyer).toMatchObject([
      {
        productId: 1,
        quantity: 20,
        quote: { quoteNumber: requested.quote.number, unitPrice: 82.5 },
      },
    ]);
  });
});
