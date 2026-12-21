import { describe, expect, it } from "vitest";
import catalog from "@nb/test-utils/fixtures/products.json";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { dueAlerts, useAlertStore } from "@/entities/alert";
import { newCustomerRecord } from "@/entities/customer";
import { normalizeRetailProduct } from "@/entities/product";
import { demoPromotions, unitPriceFor } from "@/entities/promotion";
import type { SeedContext } from "./seed";
import { seedDiscovery } from "./seed-discovery";

const now = new Date("2026-12-17T12:00:00.000Z");
const customer = (name: string) => newCustomerRecord({ name, email: `${name}@example.com` }, now);
const context: SeedContext = {
  now,
  customers: {
    emma: customer("emma"),
    liam: customer("liam"),
    sofia: customer("sofia"),
    operator: customer("olivia"),
  },
};
const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);
const byId = new Map(products.map((product) => [product.id, product]));

describe("discovery seed", () => {
  it("gives Emma two alerts that fire on the first catalogue load and two that keep waiting", async () => {
    await seedDiscovery(context);
    const { alerts } = useAlertStore.getState();
    const { emma, liam } = context.customers;
    expect(alerts.map((alert) => [alert.id, alert.customerId])).toEqual([
      ["alr_seed_1", emma.id],
      ["alr_seed_2", emma.id],
      ["alr_seed_3", emma.id],
      ["alr_seed_4", liam.id],
    ]);
    // Every alert points at a product (and variant) the shop sells.
    for (const alert of alerts) {
      const product = byId.get(alert.productId);
      expect(product).toBeDefined();
      if (alert.variantId)
        expect(product!.variants.some((variant) => variant.id === alert.variantId)).toBe(true);
    }

    const promotions = demoPromotions(now.getTime());
    const due = dueAlerts(alerts, byId, (product) =>
      unitPriceFor(product, promotions, now.getTime())
    );
    expect(due.map(({ alert }) => alert.id).sort()).toEqual(["alr_seed_2", "alr_seed_3"]);
  });
});
