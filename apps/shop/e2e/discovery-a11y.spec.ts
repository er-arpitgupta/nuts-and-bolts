import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { acceptCookies, CUSTOMERS, expect, setPreferences, test } from "./support";
import { signInAs } from "./discovery-support";

/** Pages to scan, each with something that shows once its data has loaded. */
const PAGES: Array<{ path: string; ready: (page: Page) => ReturnType<Page["locator"]> }> = [
  { path: "/", ready: (page) => page.getByRole("region", { name: "Featured campaigns" }) },
  { path: "/products", ready: (page) => page.locator("main article").first() },
  { path: "/search?q=lpatop", ready: (page) => page.getByText(/Did you mean/) },
  { path: "/deals", ready: (page) => page.locator("main article").first() },
  {
    path: "/product/85/man-plaid-shirt",
    ready: (page) => page.getByRole("region", { name: "Buy", exact: true }),
  },
  {
    path: "/product/100/apple-airpods",
    ready: (page) => page.getByRole("region", { name: "Buy", exact: true }),
  },
  { path: "/compare", ready: (page) => page.getByRole("heading", { level: 1 }) },
];

/** Lazy pages can take a while to appear while other workers run axe at full CPU. */
const PAGE_READY = { timeout: 30_000 };

/** Serious and critical axe findings of the page (or of the `include` part, without `exclude`). */
async function scan(page: Page, scope?: { include: string; exclude?: string }) {
  // Let entry animations finish so colour contrast is measured on final colours.
  await page.waitForTimeout(600);
  let builder = new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21a",
    "wcag21aa",
    "wcag22aa",
  ]);
  if (scope) builder = builder.include(scope.include);
  if (scope?.exclude) builder = builder.exclude(scope.exclude);
  const results = await builder.analyze();
  const problems: string[] = [];
  for (const violation of results.violations) {
    if (violation.impact !== "serious" && violation.impact !== "critical") continue;
    const targets = violation.nodes.map((node) => node.target.join(" "));
    if (targets.length)
      problems.push(`${violation.id} (${violation.impact}): ${targets.slice(0, 3).join(" | ")}`);
  }
  return problems;
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`discovery accessibility (${theme} theme)`, () => {
    // Each test scans several pages (~20 s alone); leave room when the suite runs in parallel.
    test.describe.configure({ timeout: 240_000 });

    test.beforeEach(async ({ page }) => {
      await setPreferences(page, { theme });
      await acceptCookies(page);
    });

    test("home, listings, product and compare pages have no serious axe violations", async ({
      page,
    }) => {
      const problems: string[] = [];
      for (const { path, ready } of PAGES) {
        await page.goto(path);
        await expect(ready(page)).toBeVisible(PAGE_READY);
        problems.push(...(await scan(page)).map((problem) => `${path}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });

    test("quick view and the review form have no serious axe violations", async ({ page }) => {
      await page.goto("/products");
      const card = page.locator("main article").first();
      await expect(card).toBeVisible(PAGE_READY);
      await card.hover();
      await card
        .getByRole("button", { name: /^Quick view: / })
        .first()
        .click();
      await expect(page.getByRole("dialog")).toBeVisible(PAGE_READY);
      const problems = (await scan(page)).map((problem) => `quick view: ${problem}`);

      await page.goto("/product/100/apple-airpods#reviews");
      await page.getByRole("button", { name: "Write a review" }).first().click();
      await expect(page.getByRole("dialog", { name: "Write a review" })).toBeVisible(PAGE_READY);
      problems.push(...(await scan(page)).map((problem) => `write review: ${problem}`));
      expect(problems).toEqual([]);
    });

    test("signed-in home, my reviews and my alerts have no serious axe violations", async ({
      page,
    }) => {
      await signInAs(page, CUSTOMERS.emma.email);
      const problems: string[] = [];
      for (const [path, heading] of [
        ["/", "Welcome back, Emma"],
        ["/account/reviews", "My reviews"],
        ["/account/alerts", "Stock & price alerts"],
      ] as const) {
        await page.goto(path);
        await expect(page.getByRole("heading", { name: heading })).toBeVisible(PAGE_READY);
        await expect(page.locator("main img").first()).toBeVisible(PAGE_READY);
        // The page content: the shell (header, account sidebar with its avatar) is shared code.
        const found = await scan(page, { include: "main", exclude: "main aside" });
        problems.push(...found.map((problem) => `${path}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });
  });
}
