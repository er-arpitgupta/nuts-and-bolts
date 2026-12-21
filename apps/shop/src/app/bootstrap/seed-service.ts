import type { SeedContext } from "./seed";

/**
 * Seeds the content slice's demo data (Emma's wedding registry, synthetic analytics events and
 * consent decisions). The data module loads on demand, so it stays out of the start-up bundle.
 */
export async function seedService(context: SeedContext): Promise<void> {
  const { seedServiceData } = await import("./seed-service-data");
  seedServiceData(context);
}
