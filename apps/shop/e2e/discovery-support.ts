import type { Page } from "@playwright/test";
import { expect, PREFIX } from "./support";

/**
 * Timeout for the first content of a page: the first visit seeds the demo data and lazy pages
 * can take a while to load while other workers keep the CPU busy.
 */
export const READY = { timeout: 30_000 };

/**
 * Signs a demo customer in without the sign-in page: loads the shop once so the demo data is
 * seeded (the data version is written last), then writes that customer's session to storage.
 * Later `page.goto` calls are signed in.
 */
export async function signInAs(page: Page, email: string) {
  await page.goto("/");
  await expect(page.locator("main")).toBeVisible(READY);
  await page.waitForFunction(
    (key) => Boolean(localStorage.getItem(key)),
    `${PREFIX}data-version`,
    READY
  );
  await page.evaluate(
    ({ prefix, address }) => {
      const customers = JSON.parse(localStorage.getItem(`${prefix}customers`) ?? "{}")?.state
        ?.customers as Array<{ id: string; email: string }>;
      const customer = customers.find((candidate) => candidate.email === address);
      if (!customer) throw new Error(`No demo customer ${address}`);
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

/** Reads the page's JSON-LD script (null when there is none). */
export async function jsonLd(page: Page): Promise<Record<string, unknown> | null> {
  const text = await page
    .locator("#page-jsonld")
    .textContent({ timeout: 5000 })
    .catch(() => null);
  return text ? (JSON.parse(text) as Record<string, unknown>) : null;
}
