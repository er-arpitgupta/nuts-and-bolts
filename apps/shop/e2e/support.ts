import { readFileSync } from "node:fs";
import { test as base, expect, type Page } from "@playwright/test";

/** The 194 DummyJSON products, captured once (same fixture as the unit tests). */
export const CATALOG = JSON.parse(
  readFileSync(
    new URL("../../../packages/test-utils/fixtures/products.json", import.meta.url),
    "utf8"
  )
) as {
  products: Array<{
    id: number;
    title: string;
    sku: string;
    category: string;
    price: number;
    discountPercentage: number;
    stock: number;
    thumbnail: string;
    images: string[];
  }>;
};

/** Demo accounts seeded by src/app/bootstrap/seed.ts (password: DEMO_PASSWORD). */
export const CUSTOMERS = {
  emma: { email: "emma@example.com", password: "Demo1234", name: "Emma Wilson" },
  liam: { email: "liam@example.com", password: "Demo1234", name: "Liam Chen" },
  operator: { email: "operator@nutsandbolts.example", password: "Demo1234", name: "Olivia Park" },
};

/** Storage prefix of the Shop (VITE_STORAGE_PREFIX). */
export const PREFIX = "nbs:";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

/**
 * `page` with the catalogue API and product images stubbed, third-party services blocked, and an
 * assertion that no uncaught error happened during the test.
 */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    await page.route(/dummyjson\.com\/products/, (route) => route.fulfill({ json: CATALOG }));
    await page.route(/cdn\.dummyjson\.com\//, (route) =>
      route.fulfill({ body: PIXEL, contentType: "image/png" })
    );
    await page.route(/\/img\/product-images\//, (route) =>
      route.fulfill({ body: PIXEL, contentType: "image/png" })
    );
    await page.route(/(accounts\.google\.com|googleapis|gstatic|google\.com\/maps)/, (route) =>
      route.abort()
    );
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await use(page);
    expect(errors, "uncaught errors in the page").toEqual([]);
  },
});

export { expect };

/**
 * Sets device preferences before the app loads (theme, language, currency). Applied once per test,
 * so a later reload keeps any change the test made through the UI.
 */
export async function setPreferences(
  page: Page,
  prefs: Partial<{
    theme: string;
    language: string;
    currency: string;
    catalogView: string;
    pageSize: number;
  }>
) {
  await page.addInitScript(
    ({ value, key }) => {
      const flag = `e2e-prefs-${JSON.stringify(value)}`;
      if (sessionStorage.getItem(flag)) return;
      sessionStorage.setItem(flag, "1");
      const current = JSON.parse(localStorage.getItem(key) || "null")?.state ?? {};
      localStorage.setItem(
        key,
        JSON.stringify({
          state: {
            theme: "system",
            language: "en",
            currency: "USD",
            catalogView: "grid",
            pageSize: 24,
            ...current,
            ...value,
          },
          version: 1,
        })
      );
    },
    { value: prefs, key: `${PREFIX}prefs` }
  );
}

/** Accepts the cookie banner up front (call before `page.goto`), so it doesn't cover the page. */
export async function acceptCookies(page: Page) {
  await page.addInitScript((key) => {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(
      key,
      JSON.stringify({
        state: {
          analytics: true,
          marketing: true,
          personalization: true,
          decidedAt: new Date().toISOString(),
        },
        version: 1,
      })
    );
  }, `${PREFIX}consent`);
}
