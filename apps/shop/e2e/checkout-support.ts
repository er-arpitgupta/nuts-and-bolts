import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, PREFIX } from "./support";

/** A cart line as the cart store keeps it (see src/entities/cart/model/cart.ts). */
interface CartLineSeed {
  productId: number;
  quantity?: number;
  variantId?: string | null;
  subscription?: string | null;
  giftWrap?: boolean;
}

/** The demo gift card seeded with $50 (src/app/bootstrap/seed-checkout.ts). */
export const DEMO_GIFT_CARD = "GIFT-2026-DEMO-0050";
/** The demo card number accepted by the checkout. */
const TEST_CARD = "4242 4242 4242 4242";
/** Lazy pages can take a while to appear when the machine is busy (parallel workers, axe). */
export const READY = { timeout: 30_000 };

/** Loads the shop once and waits until the demo data is seeded (the data version is written last). */
export async function openShop(page: Page) {
  await page.goto("/");
  await expect(page.locator("main")).toBeVisible(READY);
  await page.waitForFunction((key) => Boolean(localStorage.getItem(key)), `${PREFIX}data-version`);
}

/** Signs a demo customer in by writing their session to storage (after the demo data is seeded). */
export async function signInAs(page: Page, email: string) {
  await openShop(page);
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

/** Replaces the cart with these lines; the next `page.goto` loads them. */
export async function fillCart(
  page: Page,
  lines: CartLineSeed[],
  { updatedAt }: { updatedAt?: Date } = {}
) {
  await page.evaluate(
    ({ key, seeds, changed }) => {
      const now = new Date().toISOString();
      localStorage.setItem(
        key,
        JSON.stringify({
          state: {
            lines: seeds.map((seed) => ({
              key: [seed.productId, seed.variantId ?? "", seed.subscription ?? ""].join("|"),
              productId: seed.productId,
              variantId: seed.variantId ?? null,
              quantity: seed.quantity ?? 1,
              subscription: seed.subscription ?? null,
              giftWrap: seed.giftWrap ?? false,
              addedAt: changed ?? now,
            })),
            saved: [],
            codes: [],
            giftCards: [],
            giftMessage: "",
            updatedAt: changed ?? now,
          },
          version: 1,
        })
      );
    },
    { key: `${PREFIX}cart`, seeds: lines, changed: updatedAt?.toISOString() ?? null }
  );
}

/** Fills the card form of the payment step with the demo card. */
export async function fillTestCard(page: Page, name = "Alex Morgan") {
  await page.getByLabel("Card number").fill(TEST_CARD);
  await page.getByLabel("Expiry date").fill("12/30");
  await page.getByLabel("Security code").fill("123");
  await page.getByLabel("Name on card").fill(name);
}

/** Continues to the next checkout step and waits for its heading. */
export async function continueTo(page: Page, step: string, heading: string | RegExp) {
  await page.getByRole("button", { name: `Continue to ${step}` }).click();
  await expect(page.getByRole("heading", { name: heading, level: 2 }).first()).toBeVisible(READY);
}

/** Accepts the terms and places the order; resolves with the order number. */
export async function placeOrder(page: Page): Promise<string> {
  await page.getByRole("checkbox", { name: /I agree to the terms of sale/ }).check();
  await page.getByRole("button", { name: /^Place order/ }).click();
  await expect(page).toHaveURL(/\/checkout\/confirmation\/ORD-/, READY);
  const number = /ORD-[\w-]+/.exec(page.url())?.[0];
  if (!number) throw new Error("No order number in the confirmation URL");
  return number;
}

/** Serious and critical WCAG 2.2 AA violations on the page (axe). */
export async function axeViolations(page: Page): Promise<string[]> {
  // Let entry animations finish so colour contrast is measured on the final colours.
  await page.waitForTimeout(600);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .filter((violation) => violation.nodes.length > 0)
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.nodes
          .map((node) => node.target.join(" "))
          .slice(0, 3)
          .join(" | ")}`
    );
}
