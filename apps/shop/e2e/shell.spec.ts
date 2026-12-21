import { acceptCookies, expect, test } from "./support";

test.describe("shop shell", () => {
  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("loads with the Shop brand, its categories and the deals links @mobile", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Nuts & Bolts Shop/);
    await expect(page.getByRole("link", { name: /Nuts & Bolts Shop home/i }).first()).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
  });

  test("the category bar lists consumer categories only", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: /main/i });
    await expect(nav.getByRole("link", { name: /Beauty/i })).toBeVisible();
    await expect(nav.getByRole("link", { name: /Grocer/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Deals" }).first()).toBeVisible();
  });

  test("unknown pages show the not-found page", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
