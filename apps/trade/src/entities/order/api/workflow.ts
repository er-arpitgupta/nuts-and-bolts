import type { MessageKey } from "@nb/platform/i18n";
import { simulateLatency } from "@nb/platform/lib/async";
import { createDocumentNumber, createId } from "@nb/platform/lib/id";
import {
  estimateDelivery,
  type CartItem,
  type CartTotals,
  type ShippingMethod,
} from "@/entities/cart/model/cart";
import {
  buildInvoice,
  useInvoiceStore,
  voidInvoiceForOrder,
} from "@/entities/invoice/model/invoice";
import { notify } from "@/entities/notification";
import { can } from "@/entities/user/model/rules";
import { useAccountsStore } from "@/entities/user/model/store";
import type { Address, Company, User } from "@/entities/user/model/types";
import { availableCredit } from "../model/credit";
import { canApproveOrder, canCancelOrder, canFulfilOrder, needsApproval } from "../model/rules";
import { getOrder, useOrderStore } from "../model/store";
import type { Order, OrderEvent, PaymentMethod } from "../model/types";

/**
 * Order workflow: the operations a backend would expose (place, approve, reject, cancel, ship,
 * deliver). Each one checks permissions, updates the order, issues or voids the invoice and
 * notifies the people involved.
 */

export interface PlaceOrderInput {
  user: User;
  company: Company;
  items: CartItem[];
  totals: CartTotals;
  shippingMethod: ShippingMethod;
  shippingAddress: Address | null;
  billingAddress: Address | null;
  pickupBranchId: string | null;
  requestedDeliveryDate: string | null;
  paymentMethod: PaymentMethod;
  poNumber: string;
  notes: string;
}

type OrderResult = { ok: true; order: Order } | { ok: false; error: MessageKey };

const event = (type: OrderEvent["type"], by: string, note?: string): OrderEvent => ({
  at: new Date().toISOString(),
  type,
  by,
  ...(note ? { note } : {}),
});

const orderLink = (order: Order) => `/account/orders/${order.number}`;

function approversOf(companyId: string, exceptUserId: string): string[] {
  return useAccountsStore
    .getState()
    .users.filter(
      (user) =>
        user.companyId === companyId &&
        user.id !== exceptUserId &&
        !user.isSuperAdmin &&
        can(user, "approveOrders")
    )
    .map((user) => user.id);
}

function issueInvoiceFor(order: Order, company: Company): string {
  const { invoices, add } = useInvoiceStore.getState();
  const invoice = buildInvoice(
    {
      orderId: order.id,
      orderNumber: order.number,
      companyId: order.companyId,
      userId: order.userId,
      buyerName: order.buyerName,
      poNumber: order.poNumber,
      paymentTerms: order.paymentMethod === "card" ? "PREPAID" : company.paymentTerms,
      amount: order.totals.total,
    },
    invoices,
    { paid: order.paymentMethod === "card" }
  );
  add(invoice);
  notify(
    [order.userId],
    "invoice_issued",
    { invoice: invoice.number, order: order.number },
    `/account/invoices/${invoice.id}`
  );
  return invoice.id;
}

function validateOrder(input: PlaceOrderInput): MessageKey | null {
  if (!input.items.length) return "checkout.errors.empty";
  if (!can(input.user, "placeOrders")) return "checkout.errors.notAllowed";
  if (input.shippingMethod === "pickup" ? !input.pickupBranchId : !input.shippingAddress)
    return "checkout.errors.shippingAddress";
  if (!input.billingAddress) return "checkout.errors.billingAddress";
  if (input.company.poRequired && !input.poNumber.trim()) return "checkout.errors.poRequired";
  if (input.paymentMethod === "account") {
    if (input.company.paymentTerms === "PREPAID" || input.company.creditLimit <= 0)
      return "checkout.errors.noTerms";
    const credit = availableCredit(
      input.company,
      useInvoiceStore.getState().invoices,
      useOrderStore.getState().orders
    );
    if (input.totals.total > credit.available) return "checkout.errors.creditLimit";
  }
  return null;
}

export async function placeOrder(input: PlaceOrderInput): Promise<OrderResult> {
  const error = validateOrder(input);
  if (error) return { ok: false, error };
  await simulateLatency(700);

  const { user, company, items, totals } = input;
  const approvalRequired = needsApproval(user, totals.total);
  const now = new Date();
  const order: Order = {
    id: createId("ord"),
    number: createDocumentNumber(
      "ORD",
      useOrderStore.getState().orders.map((item) => item.number),
      now
    ),
    companyId: company.id,
    userId: user.id,
    buyerName: user.name,
    buyerEmail: user.email,
    status: approvalRequired ? "pending_approval" : "processing",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    lines: items.map((item) => ({
      productId: item.product.id,
      sku: item.product.sku,
      title: item.product.title,
      thumbnail: item.product.thumbnail,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      backordered: item.backordered,
      quoteNumber: item.quote?.quoteNumber ?? null,
    })),
    totals,
    shippingAddress: input.shippingMethod === "pickup" ? null : input.shippingAddress,
    billingAddress: input.billingAddress,
    shippingMethod: input.shippingMethod,
    pickupBranchId: input.shippingMethod === "pickup" ? input.pickupBranchId : null,
    requestedDeliveryDate: input.requestedDeliveryDate || null,
    estimatedDelivery: estimateDelivery(items, input.shippingMethod, now).toISOString(),
    paymentMethod: input.paymentMethod,
    poNumber: input.poNumber.trim(),
    notes: input.notes.trim(),
    approval: {
      required: approvalRequired,
      limit: user.orderLimit,
      decidedBy: null,
      decidedAt: null,
      comment: "",
    },
    tracking: null,
    invoiceId: null,
    events: [
      event("placed", user.name),
      ...(approvalRequired ? [event("approval_requested", user.name)] : []),
    ],
  };

  if (!approvalRequired) order.invoiceId = issueInvoiceFor(order, company);
  useOrderStore.getState().add(order);

  if (approvalRequired) {
    notify([user.id], "order_pending_approval", { order: order.number }, orderLink(order));
    notify(
      approversOf(company.id, user.id),
      "approval_requested",
      { order: order.number, buyer: user.name, total: order.totals.total },
      "/account/approvals"
    );
  } else {
    notify([user.id], "order_placed", { order: order.number }, orderLink(order));
  }
  return { ok: true, order };
}

function companyOf(order: Order): Company | null {
  return (
    useAccountsStore.getState().companies.find((company) => company.id === order.companyId) ?? null
  );
}

export async function approveOrder(
  actor: User,
  orderId: string,
  comment = ""
): Promise<OrderResult> {
  const order = getOrder(orderId);
  if (!order || !canApproveOrder(order, actor))
    return { ok: false, error: "approvals.errors.notAllowed" };
  await simulateLatency();
  const company = companyOf(order);
  const now = new Date().toISOString();
  useOrderStore.getState().update(orderId, (current) => ({
    ...current,
    status: "processing",
    approval: {
      ...current.approval,
      decidedBy: actor.name,
      decidedAt: now,
      comment: comment.trim(),
    },
    events: [...current.events, event("approved", actor.name, comment.trim())],
  }));
  const updated = getOrder(orderId)!;
  if (company && !updated.invoiceId) {
    const invoiceId = issueInvoiceFor(updated, company);
    useOrderStore.getState().update(orderId, (current) => ({ ...current, invoiceId }));
  }
  notify(
    [order.userId],
    "order_approved",
    { order: order.number, approver: actor.name },
    orderLink(order)
  );
  return { ok: true, order: getOrder(orderId)! };
}

export async function rejectOrder(
  actor: User,
  orderId: string,
  comment: string
): Promise<OrderResult> {
  const order = getOrder(orderId);
  if (!order || !canApproveOrder(order, actor))
    return { ok: false, error: "approvals.errors.notAllowed" };
  if (!comment.trim()) return { ok: false, error: "approvals.errors.reasonRequired" };
  await simulateLatency();
  const now = new Date().toISOString();
  useOrderStore.getState().update(orderId, (current) => ({
    ...current,
    status: "rejected",
    approval: {
      ...current.approval,
      decidedBy: actor.name,
      decidedAt: now,
      comment: comment.trim(),
    },
    events: [...current.events, event("rejected", actor.name, comment.trim())],
  }));
  notify(
    [order.userId],
    "order_rejected",
    { order: order.number, approver: actor.name },
    orderLink(order)
  );
  return { ok: true, order: getOrder(orderId)! };
}

export async function cancelOrder(actor: User, orderId: string, reason = ""): Promise<OrderResult> {
  const order = getOrder(orderId);
  if (!order || !canCancelOrder(order, actor))
    return { ok: false, error: "orders.errors.cannotCancel" };
  await simulateLatency();
  useOrderStore.getState().update(orderId, (current) => ({
    ...current,
    status: "cancelled",
    events: [...current.events, event("cancelled", actor.name, reason.trim())],
  }));
  voidInvoiceForOrder(orderId);
  notify([order.userId], "order_cancelled", { order: order.number }, orderLink(order));
  return { ok: true, order: getOrder(orderId)! };
}

export async function markShipped(
  actor: User,
  orderId: string,
  tracking: { carrier: string; number: string }
): Promise<OrderResult> {
  const order = getOrder(orderId);
  if (!order || !canFulfilOrder(order, actor) || order.status !== "processing")
    return { ok: false, error: "orders.errors.notAllowed" };
  if (!tracking.carrier.trim() || !tracking.number.trim())
    return { ok: false, error: "orders.errors.trackingRequired" };
  await simulateLatency();
  useOrderStore.getState().update(orderId, (current) => ({
    ...current,
    status: "shipped",
    tracking: { carrier: tracking.carrier.trim(), number: tracking.number.trim() },
    events: [
      ...current.events,
      event("shipped", actor.name, `${tracking.carrier} ${tracking.number}`),
    ],
  }));
  notify(
    [order.userId],
    "order_shipped",
    { order: order.number, carrier: tracking.carrier },
    orderLink(order)
  );
  return { ok: true, order: getOrder(orderId)! };
}

export async function markDelivered(actor: User, orderId: string): Promise<OrderResult> {
  const order = getOrder(orderId);
  if (!order || !canFulfilOrder(order, actor) || order.status !== "shipped")
    return { ok: false, error: "orders.errors.notAllowed" };
  await simulateLatency();
  useOrderStore.getState().update(orderId, (current) => ({
    ...current,
    status: "delivered",
    events: [...current.events, event("delivered", actor.name)],
  }));
  notify([order.userId], "order_delivered", { order: order.number }, orderLink(order));
  return { ok: true, order: getOrder(orderId)! };
}

/** Lines to put back in the cart for "Buy again". */
export const reorderLines = (order: Order) =>
  order.lines.map((line) => ({ productId: line.productId, quantity: line.quantity }));
