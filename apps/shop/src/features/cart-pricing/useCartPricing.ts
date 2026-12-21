import { useMemo } from "react";
import {
  computeTotals,
  freeShippingProgress,
  priceCart,
  totalsLines,
  useCartItems,
  useCartStore,
  type CartTotals,
  type TotalsInput,
} from "@/entities/cart";
import { useCurrentCustomer } from "@/entities/customer";
import { useOrdersStore, type Order } from "@/entities/order";
import { useCatalog } from "@/entities/product";
import { freeShippingThreshold, usePromotions } from "@/entities/promotion";

/** Orders that count towards "first order" offers (cancelled ones don't). */
export function hasPlacedOrder(
  orders: readonly Pick<Order, "customerId" | "email" | "status">[],
  customerId: string | null,
  email: string
): boolean {
  const address = email.trim().toLowerCase();
  return orders.some(
    (order) =>
      order.status !== "cancelled" &&
      ((customerId !== null && order.customerId === customerId) ||
        (address !== "" && order.email.toLowerCase() === address))
  );
}

/**
 * The cart priced for display and checkout: available lines, promotions (codes and automatic
 * offers), free gifts and the free-delivery progress. `email` lets checkout re-check first-order
 * offers for guests.
 */
export function useCartPricing({ email = "" }: { email?: string } = {}) {
  const cart = useCartItems();
  const { byId } = useCatalog();
  const codes = useCartStore((state) => state.codes);
  const promotions = usePromotions();
  const customer = useCurrentCustomer();
  const customerId = customer?.id ?? null;
  const contact = email || customer?.email || "";
  const placed = useOrdersStore((state) => hasPlacedOrder(state.orders, customerId, contact));

  return useMemo(() => {
    const priced = priceCart({
      items: cart.items,
      codes,
      promotions,
      byId,
      now: cart.now,
      isFirstOrder: !placed,
    });
    const threshold = freeShippingThreshold(promotions, cart.now);
    const totalsFor = (
      options: Omit<TotalsInput, "lines" | "discount" | "freeShipping"> = {}
    ): CartTotals =>
      computeTotals({
        lines: totalsLines(priced.available),
        discount: priced.promotions.discount,
        freeShipping: priced.promotions.freeShipping,
        ...options,
      });
    return {
      ...cart,
      codes,
      priced,
      isFirstOrder: !placed,
      threshold,
      progress: freeShippingProgress(priced.subtotal, threshold),
      totalsFor,
    };
  }, [cart, codes, promotions, byId, placed]);
}

export type CartPricing = ReturnType<typeof useCartPricing>;
