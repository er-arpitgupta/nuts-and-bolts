import { useShallow } from "zustand/react/shallow";
import { useOrdersStore } from "./store";

/** A customer's orders, newest first (reactive). */
export const useCustomerOrders = (customerId: string | null | undefined) =>
  useOrdersStore(
    useShallow((state) =>
      customerId ? state.orders.filter((order) => order.customerId === customerId) : []
    )
  );

/** A customer's returns, newest first (reactive). */
export const useCustomerReturns = (customerId: string | null | undefined) =>
  useOrdersStore(
    useShallow((state) =>
      customerId ? state.returns.filter((request) => request.customerId === customerId) : []
    )
  );

export const useOrder = (number: string | undefined) =>
  useOrdersStore((state) => state.orders.find((order) => order.number === number) ?? null);
