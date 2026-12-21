import { createDocumentNumber, createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import type { Order, OrderEvent, OrderStatus, ReturnRequest } from "./types";

/** Statuses in which the customer can still cancel. */
export const CANCELLABLE: readonly OrderStatus[] = ["pending_payment", "confirmed", "processing"];
/** Statuses from which items can be returned. */
export const RETURNABLE: readonly OrderStatus[] = ["delivered", "collected", "partially_returned"];
/** Days after delivery during which a return can be started. */
export const RETURN_WINDOW_DAYS = 30;

const event = (type: OrderEvent["type"], by: OrderEvent["by"], note?: string): OrderEvent => ({
  type,
  at: new Date().toISOString(),
  by,
  ...(note ? { note } : {}),
});

interface OrdersState {
  orders: Order[];
  returns: ReturnRequest[];
  replaceAll(data: { orders: Order[]; returns: ReturnRequest[] }): void;
  add(order: Order): void;
  update(number: string, updater: (order: Order) => Order): void;
  addReturn(request: ReturnRequest): void;
  updateReturn(id: string, updater: (request: ReturnRequest) => ReturnRequest): void;
}

/** Orders and returns of every customer and guest (a stand-in for the order service). */
export const useOrdersStore = createPersistedStore<OrdersState>(
  { name: "orders", partialize: ({ orders, returns }) => ({ orders, returns }) },
  (set) => ({
    orders: [],
    returns: [],
    replaceAll: ({ orders, returns }) => set({ orders, returns }),
    add: (order) => set((state) => ({ orders: [order, ...state.orders] })),
    update: (number, updater) =>
      set((state) => ({
        orders: state.orders.map((order) => (order.number === number ? updater(order) : order)),
      })),
    addReturn: (request) => set((state) => ({ returns: [request, ...state.returns] })),
    updateReturn: (id, updater) =>
      set((state) => ({
        returns: state.returns.map((request) => (request.id === id ? updater(request) : request)),
      })),
  })
);

const orders = () => useOrdersStore.getState();

export const newOrderNumber = (now = new Date()) =>
  createDocumentNumber(
    "ORD",
    orders().orders.map((order) => order.number),
    now
  );

export const newReturnNumber = (now = new Date()) =>
  createDocumentNumber(
    "RMA",
    orders().returns.map((request) => request.number),
    now
  );

export const findOrder = (number: string) =>
  orders().orders.find((order) => order.number === number) ?? null;

/** A guest (or anyone) finds an order with its number and the e-mail used at checkout. */
export function lookupOrder(number: string, email: string): Order | null {
  const order = findOrder(number.trim().toUpperCase());
  return order && order.email.toLowerCase() === email.trim().toLowerCase() ? order : null;
}

/** Order actions used by checkout, the account area and the back office. */
export const orderActions = {
  setStatus(number: string, status: OrderStatus, by: OrderEvent["by"] = "operator", note?: string) {
    orders().update(number, (order) => ({
      ...order,
      status,
      events: [...order.events, event(status, by, note)],
    }));
  },
  addNote(number: string, note: string, by: OrderEvent["by"] = "operator") {
    orders().update(number, (order) => ({
      ...order,
      events: [...order.events, event("note", by, note)],
    }));
  },
  setTracking(number: string, tracking: NonNullable<Order["tracking"]>) {
    orders().update(number, (order) => ({
      ...order,
      tracking,
      events: [
        ...order.events,
        event("tracking_added", "operator", `${tracking.carrier} ${tracking.number}`),
      ],
    }));
  },
  /** Customer cancellation (only while the order is not packed yet). */
  cancel(number: string, reason?: string): boolean {
    const order = findOrder(number);
    if (!order || !CANCELLABLE.includes(order.status)) return false;
    orders().update(number, (current) => ({
      ...current,
      status: "cancelled",
      payment: { ...current.payment, status: "refunded" },
      events: [...current.events, event("cancelled", "customer", reason)],
    }));
    return true;
  },
  requestReturn(
    input: Omit<ReturnRequest, "id" | "number" | "createdAt" | "status" | "refundAmount" | "events">
  ): ReturnRequest {
    const request: ReturnRequest = {
      ...input,
      id: createId("rma"),
      number: newReturnNumber(),
      createdAt: new Date().toISOString(),
      status: "requested",
      refundAmount: null,
      events: [event("return_requested", "customer")],
    };
    orders().addReturn(request);
    orders().update(input.orderNumber, (order) => ({
      ...order,
      events: [...order.events, event("return_requested", "customer", request.number)],
    }));
    return request;
  },
  decideReturn(id: string, approve: boolean, note?: string) {
    orders().updateReturn(id, (request) => ({
      ...request,
      status: approve ? "approved" : "rejected",
      events: [
        ...request.events,
        event(approve ? "return_approved" : "return_rejected", "operator", note),
      ],
    }));
  },
  markReturnReceived(id: string) {
    orders().updateReturn(id, (request) => ({
      ...request,
      status: "received",
      events: [...request.events, event("note", "operator", "received")],
    }));
  },
  /** Refunds a return and marks the order (partially) returned. */
  refund(id: string, amount: number) {
    const request = orders().returns.find((candidate) => candidate.id === id);
    if (!request) return;
    orders().updateReturn(id, (current) => ({
      ...current,
      status: "refunded",
      refundAmount: amount,
      events: [...current.events, event("refund_issued", "operator")],
    }));
    orders().update(request.orderNumber, (order) => {
      const returnedUnits = orders()
        .returns.filter(
          (candidate) => candidate.orderNumber === order.number && candidate.status === "refunded"
        )
        .flatMap((candidate) => candidate.lines)
        .reduce((sum, line) => sum + line.quantity, 0);
      const orderedUnits = order.lines.reduce((sum, line) => sum + line.quantity, 0);
      const status: OrderStatus = returnedUnits >= orderedUnits ? "returned" : "partially_returned";
      return {
        ...order,
        status,
        payment: {
          ...order.payment,
          status: status === "returned" ? "refunded" : "partially_refunded",
        },
        events: [...order.events, event("refund_issued", "operator", request.number)],
      };
    });
  },
};
