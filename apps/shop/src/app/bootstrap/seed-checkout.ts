import type { SeedContext } from "./seed";

/** The demo gift card ($50, unused): try it at checkout. */
export const DEMO_GIFT_CARD = "GIFT-2026-DEMO-0050";

/**
 * Checkout slice data: Emma's Rewards ledger (matching her orders' points, the welcome bonus and
 * the referral bonus for Liam), her saved cards, a demo gift card and her monthly body wash
 * subscription from ORD-SEED-1004. Runs after `seedOrders`. The data and its stores load on
 * demand, so they stay out of the start-up bundle.
 */
export async function seedCheckout(context: SeedContext): Promise<void> {
  const { seedCheckoutData } = await import("./seed-checkout-data");
  seedCheckoutData(context);
}
