import { describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import catalog from "@nb/test-utils/fixtures/products.json";
import { renderWithProviders } from "@nb/test-utils/render";
import { useNotificationStore } from "@nb/commerce/notification";
import { createAlert, useAlertStore, type AlertInput } from "@/entities/alert";
import { AlertWatcher } from "./AlertWatcher";

const alert = (patch: Partial<AlertInput>) =>
  createAlert({
    type: "back_in_stock",
    productId: 100,
    variantId: "100:black:-",
    customerId: "cus_1",
    email: "emma@example.com",
    targetPrice: null,
    priceAtCreation: 109.19,
    ...patch,
  });

describe("alert watcher", () => {
  it("triggers met alerts once the catalogue loads and notifies their customers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(catalog), { status: 200 }))
    );
    const back = alert({});
    const waiting = alert({ variantId: "100:red:-" });
    const cheaper = alert({
      type: "price_drop",
      variantId: null,
      customerId: null,
      email: "guest@example.com",
      priceAtCreation: 999,
    });
    useAlertStore.getState().replaceAll([back, waiting, cheaper]);
    renderWithProviders(<AlertWatcher />);

    await waitFor(() =>
      expect(useAlertStore.getState().alerts.filter((item) => item.triggeredAt)).toHaveLength(2)
    );
    const byId = new Map(useAlertStore.getState().alerts.map((item) => [item.id, item]));
    expect(byId.get(back.id)!.triggeredAt).not.toBeNull();
    expect(byId.get(cheaper.id)!.triggeredAt).not.toBeNull();
    expect(byId.get(waiting.id)!.triggeredAt).toBeNull();
    // Guests have no notification centre: only the customer's alert sends one.
    expect(useNotificationStore.getState().notifications).toMatchObject([
      {
        userId: "cus_1",
        type: "back_in_stock",
        params: { name: "Apple Airpods" },
        link: "/product/100/apple-airpods?variant=100%3Ablack%3A-",
      },
    ]);
  });
});
