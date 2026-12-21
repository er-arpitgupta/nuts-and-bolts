import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { acceptCookies, CUSTOMERS, expect, setPreferences, test } from "./support";
import { signIn } from "./content-support";

/** Pages to scan, each with something that shows once its data has loaded. */
const PAGES: Array<{ path: string; operator?: boolean; ready: (page: Page) => Locator }> = [
  { path: "/help", ready: (page) => page.getByRole("heading", { name: "Orders & tracking" }) },
  { path: "/contact", ready: (page) => page.getByRole("button", { name: "Send message" }) },
  {
    path: "/blog/gifts-under-50",
    ready: (page) =>
      page.getByRole("region", { name: "Shop the story" }).locator("article").first(),
  },
  {
    path: "/admin",
    operator: true,
    ready: (page) => page.getByRole("heading", { name: "Revenue per day" }),
  },
];

/** Lazy pages can take a while to appear while other workers run axe at full CPU. */
const PAGE_READY = { timeout: 30_000 };

async function scan(page: Page) {
  // Let entry animations finish so colour contrast is measured on final colours.
  await page.waitForTimeout(600);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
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
  test.describe(`content accessibility (${theme} theme)`, () => {
    // Each test scans several pages (~20 s alone); leave room when the suite runs in parallel.
    test.describe.configure({ timeout: 240_000 });

    test.beforeEach(async ({ page }) => {
      await setPreferences(page, { theme });
      await acceptCookies(page);
    });

    test("help, contact, a journal story and the back office have no serious axe violations", async ({
      page,
    }) => {
      const problems: string[] = [];
      for (const { path, operator, ready } of PAGES) {
        if (operator) await signIn(page, CUSTOMERS.operator.email);
        await page.goto(path);
        await expect(ready(page)).toBeVisible(PAGE_READY);
        problems.push(...(await scan(page)).map((problem) => `${path}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });

    test("the cookie banner, its settings and the chat panel have no serious axe violations", async ({
      page,
    }) => {
      await page.goto("/policies/cookies");
      await page.getByRole("main").getByRole("button", { name: "Cookie settings" }).click();
      const banner = page.getByRole("region", { name: "We value your privacy" });
      await expect(banner).toBeVisible(PAGE_READY);
      const problems = (await scan(page)).map((problem) => `banner: ${problem}`);
      await banner.getByRole("button", { name: "Customise" }).click();
      const dialog = page.getByRole("dialog", { name: "Cookie settings" });
      await expect(dialog).toBeVisible();
      problems.push(...(await scan(page)).map((problem) => `consent dialog: ${problem}`));
      await dialog.getByRole("button", { name: "Accept all" }).click();

      await page.getByRole("button", { name: "Chat with us" }).click();
      await expect(page.getByRole("dialog", { name: "Bolt, the shop assistant" })).toBeVisible();
      problems.push(...(await scan(page)).map((problem) => `chat: ${problem}`));
      expect(problems).toEqual([]);
    });
  });
}
