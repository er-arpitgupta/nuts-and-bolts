import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import catalog from "@nb/test-utils/fixtures/products.json";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { indexById, normalizeRetailProduct, variantId } from "@/entities/product";
import {
  alertsOf,
  belongsTo,
  createAlert,
  dueAlerts,
  isBackInStock,
  markTriggered,
  pendingAlertFor,
  upsertAlert,
  watchedPrice,
} from "./alerts";
import { useAlertStore, useAlertsOf, usePendingAlert } from "./store";
import type { AlertInput } from "./types";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);
const byId = indexById(products);
const airpods = byId.get(100)!;
const soldOutRed = variantId(100, "red", null);
const inStockBlack = variantId(100, "black", null);
const now = new Date("2026-12-17T10:00:00Z");

const input = (patch: Partial<AlertInput> = {}): AlertInput => ({
  type: "back_in_stock",
  productId: 100,
  variantId: soldOutRed,
  customerId: "cus_1",
  email: "Emma@Example.com ",
  targetPrice: null,
  priceAtCreation: 109.19,
  ...patch,
});

describe("alert ownership", () => {
  it("matches customers by id and guests by e-mail", () => {
    const customer = createAlert(input(), now);
    const guest = createAlert(input({ customerId: null, email: "guest@example.com" }), now);
    expect(customer.email).toBe("emma@example.com");
    expect(belongsTo(customer, { customerId: "cus_1", email: null })).toBe(true);
    expect(belongsTo(customer, { customerId: "cus_2", email: "emma@example.com" })).toBe(false);
    expect(belongsTo(guest, { customerId: null, email: "GUEST@example.com" })).toBe(true);
    // A customer also sees the alerts they left as a guest with their e-mail address.
    expect(belongsTo(guest, { customerId: "cus_9", email: "guest@example.com" })).toBe(true);
    expect(belongsTo(guest, { customerId: null, email: null })).toBe(false);
  });

  it("finds the owner's waiting alert and replaces it instead of duplicating", () => {
    const first = createAlert(input({ type: "price_drop", targetPrice: 99 }), now);
    const second = createAlert(input({ type: "price_drop", targetPrice: 89 }), now);
    const other = createAlert(input({ customerId: "cus_2", email: "liam@example.com" }), now);
    const alerts = upsertAlert(upsertAlert([other], first), second);
    expect(alerts).toHaveLength(2);
    expect(
      pendingAlertFor(
        alerts,
        { type: "price_drop", productId: 100, variantId: soldOutRed },
        {
          customerId: "cus_1",
          email: null,
        }
      )?.targetPrice
    ).toBe(89);
    expect(
      pendingAlertFor(
        alerts,
        { type: "back_in_stock", productId: 100, variantId: null },
        {
          customerId: "cus_1",
          email: null,
        }
      )
    ).toBeNull();
  });

  it("keeps a target price only on price-drop alerts", () => {
    expect(createAlert(input({ targetPrice: 50 }), now).targetPrice).toBeNull();
    const drop = createAlert(input({ type: "price_drop", targetPrice: null }), now);
    expect(watchedPrice(drop)).toBe(109.19);
    expect(watchedPrice({ targetPrice: 80, priceAtCreation: 100 })).toBe(80);
    expect(drop.triggeredAt).toBeNull();
    expect(drop.createdAt).toBe(now.toISOString());
  });
});

describe("due alerts", () => {
  const price = (product: { price: number }) => product.price;

  it("triggers back-in-stock alerts once the variant (or product) has stock", () => {
    expect(isBackInStock(airpods, soldOutRed)).toBe(false);
    expect(isBackInStock(airpods, inStockBlack)).toBe(true);
    const waiting = createAlert(input(), now);
    const back = createAlert(input({ variantId: inStockBlack }), now);
    const whole = createAlert(input({ variantId: null }), now);
    const gone = createAlert(input({ productId: 99_999 }), now);
    const due = dueAlerts([waiting, back, whole, gone], byId, price);
    expect(due.map((entry) => entry.alert.id)).toEqual([back.id, whole.id]);
    expect(due[0]!.product).toBe(airpods);
    expect(due[0]!.price).toBe(airpods.price);
  });

  it("triggers price-drop alerts when today's price is below the watched price", () => {
    const watching = createAlert(
      input({ type: "price_drop", variantId: null, priceAtCreation: airpods.price }),
      now
    );
    const below = createAlert(
      input({ type: "price_drop", variantId: null, priceAtCreation: 129.99 }),
      now
    );
    const target = createAlert(
      input({ type: "price_drop", variantId: null, targetPrice: 100, priceAtCreation: 129.99 }),
      now
    );
    expect(
      dueAlerts([watching, below, target], byId, price).map((entry) => entry.alert.id)
    ).toEqual([below.id]);
    // A flash sale price counts.
    const flash = dueAlerts([target], byId, () => 95);
    expect(flash).toHaveLength(1);
    expect(flash[0]!.price).toBe(95);
  });

  it("marks alerts triggered once and skips triggered alerts", () => {
    const alert = createAlert(input({ variantId: inStockBlack }), now);
    const [marked] = markTriggered([alert], [alert.id], "2026-12-18T00:00:00.000Z");
    expect(marked!.triggeredAt).toBe("2026-12-18T00:00:00.000Z");
    expect(markTriggered([marked!], [alert.id], "2027-01-01T00:00:00.000Z")[0]!.triggeredAt).toBe(
      "2026-12-18T00:00:00.000Z"
    );
    expect(dueAlerts([marked!], byId, price)).toEqual([]);
  });

  it("lists the owner's alerts with waiting ones first, newest first", () => {
    const old = createAlert(input(), new Date("2026-12-01T00:00:00Z"));
    const recent = createAlert(input({ productId: 85 }), new Date("2026-12-10T00:00:00Z"));
    const done = {
      ...createAlert(input({ productId: 1 }), new Date("2026-12-15T00:00:00Z")),
      triggeredAt: "2026-12-16T00:00:00.000Z",
    };
    const foreign = createAlert(input({ customerId: "cus_2", email: "x@example.com" }), now);
    expect(
      alertsOf([old, done, foreign, recent], { customerId: "cus_1", email: null }).map(
        (alert) => alert.id
      )
    ).toEqual([recent.id, old.id, done.id]);
  });
});

describe("alert store", () => {
  it("adds, finds, triggers and removes alerts", () => {
    const owner = { customerId: "cus_1", email: "emma@example.com" };
    const { result } = renderHook(() => ({
      mine: useAlertsOf(owner),
      pending: usePendingAlert(
        { type: "back_in_stock", productId: 100, variantId: soldOutRed },
        owner
      ),
    }));
    expect(result.current.mine).toEqual([]);
    let created!: ReturnType<ReturnType<typeof useAlertStore.getState>["add"]>;
    act(() => {
      created = useAlertStore.getState().add(input());
    });
    expect(result.current.pending?.id).toBe(created.id);
    expect(result.current.mine).toHaveLength(1);
    act(() => useAlertStore.getState().markTriggered([created.id]));
    expect(result.current.pending).toBeNull();
    expect(useAlertStore.getState().alerts[0]!.triggeredAt).not.toBeNull();
    act(() => useAlertStore.getState().remove(created.id));
    expect(result.current.mine).toEqual([]);
    act(() => useAlertStore.getState().replaceAll([created]));
    expect(useAlertStore.getState().alerts).toEqual([created]);
  });
});
