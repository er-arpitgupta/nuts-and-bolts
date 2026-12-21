import type { Invoice } from "@/entities/invoice";
import type { Order } from "@/entities/order";
import type { Quote } from "@/entities/quote";
import { newUserRecord, type User } from "@/entities/user";

/** Minimal records for unit tests of the order, invoice, approval and dashboard models. */

export const makeUser = (fields: Partial<User> & Pick<User, "id">): User =>
  newUserRecord({
    name: fields.id,
    email: `${fields.id}@example.test`,
    companyId: "co-a",
    ...fields,
  });

export function makeOrder(fields: Partial<Order> & { total?: number } = {}): Order {
  const { total = 100, ...rest } = fields;
  return {
    id: "ord-1",
    number: "ORD-1",
    companyId: "co-a",
    userId: "buyer",
    buyerName: "Bea Buyer",
    buyerEmail: "bea@example.test",
    status: "processing",
    createdAt: "2026-12-10T10:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
    lines: [
      {
        productId: 1,
        sku: "SKU-1",
        title: "Hex bolt",
        thumbnail: "",
        quantity: 10,
        unitPrice: 5,
        lineTotal: 50,
        backordered: 0,
        quoteNumber: null,
      },
      {
        productId: 2,
        sku: "SKU-2",
        title: "Wing nut",
        thumbnail: "",
        quantity: 5,
        unitPrice: 10,
        lineTotal: 50,
        backordered: 0,
        quoteNumber: "RFQ-9",
      },
    ],
    totals: {
      subtotal: total,
      tierSavings: 0,
      shipping: 0,
      tax: 0,
      total,
      units: 15,
    },
    shippingAddress: null,
    billingAddress: null,
    shippingMethod: "standard",
    pickupBranchId: null,
    requestedDeliveryDate: null,
    estimatedDelivery: null,
    paymentMethod: "account",
    poNumber: "PO-77",
    notes: "",
    approval: { required: false, limit: null, decidedBy: null, decidedAt: null, comment: "" },
    tracking: null,
    invoiceId: null,
    events: [],
    ...rest,
  };
}

export function makeInvoice(fields: Partial<Invoice> = {}): Invoice {
  return {
    id: "inv-1",
    number: "INV-1",
    orderId: "ord-1",
    orderNumber: "ORD-1",
    companyId: "co-a",
    userId: "buyer",
    buyerName: "Bea Buyer",
    poNumber: "PO-77",
    paymentTerms: "NET30",
    amount: 100,
    issuedAt: "2026-12-01T10:00:00.000Z",
    dueAt: "2026-12-31T10:00:00.000Z",
    paidAt: null,
    voidedAt: null,
    ...fields,
  };
}

export function makeQuote(fields: Partial<Quote> = {}): Quote {
  return {
    id: "qte-1",
    number: "RFQ-1",
    companyId: "co-a",
    userId: "buyer",
    buyerName: "Bea Buyer",
    buyerEmail: "bea@example.test",
    status: "quoted",
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-02T10:00:00.000Z",
    lines: [],
    messages: [],
    validUntil: "2027-01-01T10:00:00.000Z",
    respondedAt: "2026-12-02T10:00:00.000Z",
    respondedBy: "Op",
    ...fields,
  };
}
