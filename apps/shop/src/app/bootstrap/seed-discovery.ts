import type { SeedContext } from "./seed";

/**
 * Discovery slice data: back-in-stock and price-drop alerts of the demo customers. Two of Emma's
 * are met as soon as the catalogue loads (she gets "back in stock" and "price drop"
 * notifications); the others keep waiting. The data and the alert store load on demand, so they
 * stay out of the start-up bundle.
 */
export async function seedDiscovery(context: SeedContext): Promise<void> {
  const { seedDiscoveryData } = await import("./seed-discovery-data");
  seedDiscoveryData(context);
}
