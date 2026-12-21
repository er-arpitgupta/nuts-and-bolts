import type { BrowserContext, Page } from "@playwright/test";
import { expect, PREFIX } from "./support";

/**
 * Signs a demo account in without the sign-in page: loads the shop once so the demo data is
 * seeded, then stores that account's session. Later `page.goto` calls are signed in.
 */
export async function signIn(page: Page, email: string) {
  await page.goto("/help");
  // The first visit seeds the demo data (password hashing included), which is slow under load.
  await expect(page.locator("main")).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction((key) => Boolean(localStorage.getItem(key)), `${PREFIX}customers`);
  await page.evaluate(
    ({ prefix, address }) => {
      const customers = JSON.parse(localStorage.getItem(`${prefix}customers`) ?? "{}")?.state
        ?.customers as Array<{ id: string; email: string }>;
      const customer = customers.find((candidate) => candidate.email === address);
      if (!customer) throw new Error(`No demo account ${address}`);
      localStorage.setItem(
        `${prefix}session`,
        JSON.stringify({
          state: { session: { customerId: customer.id, expiresAt: Date.now() + 86_400_000 } },
          version: 1,
        })
      );
    },
    { prefix: PREFIX, address: email }
  );
}

/** State of a persisted store as saved on the device (null when nothing is stored). */
export async function storedState<T>(page: Page, name: string): Promise<T | null> {
  return page.evaluate(
    (key) => (JSON.parse(localStorage.getItem(key) ?? "null")?.state ?? null) as T | null,
    `${PREFIX}${name}`
  );
}

/** The page's JSON-LD (null when there is none). */
export async function readJsonLd(page: Page): Promise<Record<string, unknown> | null> {
  const text = await page
    .locator("#page-jsonld")
    .textContent({ timeout: 5000 })
    .catch(() => null);
  return text ? (JSON.parse(text) as Record<string, unknown>) : null;
}

/**
 * "Share" buttons copy the link when there's no native share sheet: remove it (headless Chrome may
 * have one) and allow the test to read the clipboard.
 */
export async function shareByCopying(page: Page, context: BrowserContext) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "share", { value: undefined, configurable: true });
  });
}

export const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
