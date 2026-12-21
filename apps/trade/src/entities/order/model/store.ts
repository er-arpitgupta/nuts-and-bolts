import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import type { Order } from "./types";

interface OrderState {
  orders: Order[];
  add(order: Order): void;
  update(orderId: string, updater: (order: Order) => Order): void;
}

export const useOrderStore = createPersistedStore<OrderState>(
  { name: "orders", partialize: ({ orders }) => ({ orders }) },
  (set) => ({
    orders: [],
    add: (order) => set((state) => ({ orders: [order, ...state.orders] })),
    update: (orderId, updater) =>
      set((state) => ({
        orders: state.orders.map((order) =>
          order.id === orderId ? { ...updater(order), updatedAt: new Date().toISOString() } : order
        ),
      })),
  })
);

export const useOrders = () => useOrderStore((state) => state.orders);

export const useOrderByNumber = (number: string | undefined) =>
  useOrderStore((state) => state.orders.find((order) => order.number === number) ?? null);

export const getOrder = (orderId: string) =>
  useOrderStore.getState().orders.find((order) => order.id === orderId) ?? null;
