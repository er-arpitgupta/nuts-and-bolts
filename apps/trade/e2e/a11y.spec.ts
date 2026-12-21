import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, setPreferences, signIn, test, USERS } from "./support";

const PUBLIC_PAGES = [
  "/",
  "/products",
  "/product/100/apple-airpods",
  "/help",
  "/contact",
  "/login",
  "/register",
  "/register/status",
];
const PRIVATE_PAGES = [
  "/cart",
  "/quick-order",
  "/account",
  "/account/orders",
  "/account/invoices",
  "/account/quotes",
  "/account/lists",
  "/account/profile",
];
/** Store operator pages for reviewing trade-account applications. */
const OPERATOR_PAGES = ["/admin/applications", "/admin/applications/app-seed-1"];

/** Lazy pages can take a while to appear while other workers run axe at full CPU. */
const PAGE_READY = { timeout: 30_000 };

async function scan(page: Page) {
  // Let entry animations finish so colour contrast is measured on final colours.
  await page.waitForTimeout(600);
  const builder = new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21a",
    "wcag21aa",
    "wcag22aa",
  ]);
  const results = await builder.analyze();
  return results.violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.nodes
          .map((node) => node.target.join(" "))
          .slice(0, 3)
          .join(" | ")}`
    );
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`accessibility (${theme} theme)`, () => {
    // Each test scans up to 8 pages (~20 s alone); leave room when the suite runs in parallel.
    test.describe.configure({ timeout: 240_000 });

    test(`public pages have no serious axe violations`, async ({ page }) => {
      await setPreferences(page, { theme });
      const problems: string[] = [];
      for (const path of PUBLIC_PAGES) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible(PAGE_READY);
        problems.push(...(await scan(page)).map((problem) => `${path}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });

    test(`account pages have no serious axe violations`, async ({ page }) => {
      await setPreferences(page, { theme });
      await signIn(page, USERS.buyer);
      const problems: string[] = [];
      for (const path of PRIVATE_PAGES) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible(PAGE_READY);
        problems.push(...(await scan(page)).map((problem) => `${path}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });

    test(`application review pages have no serious axe violations`, async ({ page }) => {
      await setPreferences(page, { theme });
      await signIn(page, USERS.operator);
      const problems: string[] = [];
      for (const path of OPERATOR_PAGES) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible(PAGE_READY);
        problems.push(...(await scan(page)).map((problem) => `${path}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });
  });
}
