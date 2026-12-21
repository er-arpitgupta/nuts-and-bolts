import { loyaltyActions, loyaltySummaryOf, pointsForPurchase } from "@/entities/loyalty";
import type { Customer } from "@/entities/customer";
import { useOrdersStore } from "@/entities/order";

/**
 * Links the guest orders placed with the customer's e-mail address to their new account and
 * credits the Rewards points those orders would have earned. Returns the orders claimed.
 */
export function claimGuestOrders(customer: Pick<Customer, "id" | "email">, now: Date = new Date()) {
  const email = customer.email.toLowerCase();
  const claimable = useOrdersStore
    .getState()
    .orders.filter((order) => order.customerId === null && order.email.toLowerCase() === email);
  for (const order of claimable) {
    const earned =
      order.status === "cancelled"
        ? 0
        : pointsForPurchase(
            order.totals.subtotal - order.totals.discount,
            loyaltySummaryOf(customer.id).tier
          );
    useOrdersStore.getState().update(order.number, (current) => ({
      ...current,
      customerId: customer.id,
      pointsEarned: earned,
    }));
    if (earned > 0)
      loyaltyActions.recordOrder(
        customer.id,
        { orderNumber: order.number, earned, redeemed: 0 },
        now
      );
  }
  return claimable.map((order) => order.number);
}
