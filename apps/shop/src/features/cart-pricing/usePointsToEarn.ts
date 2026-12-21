import { useCurrentCustomer } from "@/entities/customer";
import type { CartTotals } from "@/entities/cart";
import { pointsForPurchase, useLoyalty } from "@/entities/loyalty";

/** Rewards points the order would earn (with the customer's tier multiplier). */
export function usePointsToEarn(totals: Pick<CartTotals, "subtotal" | "discount">) {
  const customer = useCurrentCustomer();
  const loyalty = useLoyalty(customer?.id);
  return {
    points: pointsForPurchase(totals.subtotal - totals.discount, loyalty.tier),
    signedIn: Boolean(customer),
    balance: loyalty.balance,
    tier: loyalty.tier,
  };
}
