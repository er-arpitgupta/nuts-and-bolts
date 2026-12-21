import { readFileSync } from "node:fs";
import { test as base, expect, type Page } from "@playwright/test";
import { sellsCategory } from "../../../packages/commerce/src/product/channels";

/**
 * The 194 DummyJSON products, captured once (same fixture as the unit tests). The stubbed API
 * returns all of them, like the real one; the trade storefront keeps the categories it sells.
 */
const CATALOG = JSON.parse(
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
    minimumOrderQuantity: number;
    thumbnail: string;
    images: string[];
  }>;
};

/** What Nuts & Bolts Trade sells: 122 products in 9 categories. */
export const TRADE_PRODUCTS = CATALOG.products.filter((product) =>
  sellsCategory("trade", product.category)
);

/** Demo accounts seeded by src/app/bootstrap/seed.ts. */
export const USERS = {
  buyer: { email: "neha.sharma@gmail.com", password: "pass1234", name: "Neha Sharma" },
  approver: { email: "simran.kaur@gmail.com", password: "hello2025", name: "Simran Kaur" },
  operator: { email: "arpit.gupta1@gmail.com", password: "abcd1234", name: "Arpit Gupta" },
  noAddress: { email: "rohan.verma@gmail.com", password: "secure5678", name: "Rohan Verma" },
};

/** Trade-account applications seeded by src/app/bootstrap/seed.ts. */
export const APPLICATIONS = {
  pending: {
    id: "app-seed-1",
    reference: "APP-SEED-4001",
    email: "maria.lopez@harborviewhotels.example",
    company: "Harbor View Hotels Inc.",
    contact: "Maria Lopez",
  },
  rejected: {
    id: "app-seed-3",
    reference: "APP-SEED-4003",
    email: "tom.becker@sunnysidediner.example",
    company: "Sunny Side Diner LLC",
    contact: "Tom Becker",
  },
};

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
    // Thumbnails mirrored onto the site (`/img/…`): stubbed too, so tests don't depend on the
    // build having been able to download them.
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

export async function signIn(
  page: Page,
  user: { email: string; password: string },
  { from = "/login" } = {}
) {
  await page.goto(from);
  await page.getByRole("textbox", { name: "Work email" }).fill(user.email);
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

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
  await page.addInitScript((value) => {
    const flag = `e2e-prefs-${JSON.stringify(value)}`;
    if (sessionStorage.getItem(flag)) return;
    sessionStorage.setItem(flag, "1");
    const current = JSON.parse(localStorage.getItem("nb:prefs") || "null")?.state ?? {};
    localStorage.setItem(
      "nb:prefs",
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
  }, prefs);
}
