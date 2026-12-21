import { useAlertStore, type ProductAlert } from "@/entities/alert";
import { optionsFor, variantId } from "@/entities/product";
import type { SeedContext } from "./seed";

const DAY = 86_400_000;

/** The demo customers' back-in-stock and price-drop alerts (see `seedDiscovery`). */
function demoAlerts({ now, customers }: SeedContext): ProductAlert[] {
  const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * DAY).toISOString();
  const { emma, liam } = customers;
  const forEmma = {
    customerId: emma.id,
    email: emma.email,
    targetPrice: null,
    triggeredAt: null,
  };
  const shirtColor = optionsFor(85, "mens-shirts").colors[0]?.id ?? null;
  return [
    {
      ...forEmma,
      id: "alr_seed_1",
      type: "back_in_stock",
      // The red Apple AirPods are sold out.
      productId: 100,
      variantId: variantId(100, "red", null),
      priceAtCreation: 109.19,
      createdAt: at(6),
    },
    {
      ...forEmma,
      id: "alr_seed_2",
      type: "price_drop",
      // Watched before the markdown: today's price is lower.
      productId: 124,
      variantId: null,
      priceAtCreation: 899.99,
      createdAt: at(20),
    },
    {
      ...forEmma,
      id: "alr_seed_3",
      type: "back_in_stock",
      // Back in her size.
      productId: 85,
      variantId: variantId(85, shirtColor, "S"),
      priceAtCreation: 27.99,
      createdAt: at(9),
    },
    {
      id: "alr_seed_4",
      type: "price_drop",
      productId: 2,
      variantId: null,
      customerId: liam.id,
      email: liam.email,
      targetPrice: 12,
      priceAtCreation: 16.39,
      createdAt: at(3),
      triggeredAt: null,
    },
  ];
}

export function seedDiscoveryData(context: SeedContext): void {
  useAlertStore.getState().replaceAll(demoAlerts(context));
}
