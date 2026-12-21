import type { Order } from "@/entities/order";

/** Orders that were (or will be) fulfilled count as purchases. */
const NOT_BOUGHT: ReadonlySet<Order["status"]> = new Set(["pending_payment", "cancelled"]);

/** Product ids the customer bought, most recent order first, without duplicates (pure). */
export function purchasedProductIds(
  orders: ReadonlyArray<Pick<Order, "status" | "createdAt" | "lines">>
): number[] {
  const ids = new Set<number>();
  for (const order of [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (NOT_BOUGHT.has(order.status)) continue;
    for (const line of order.lines) if (!line.gift) ids.add(line.productId);
  }
  return [...ids];
}
