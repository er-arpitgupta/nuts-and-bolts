import { acceptCookies, expect, setPreferences, test } from "./support";
import { READY, jsonLd } from "./discovery-support";

test.describe("discovery: product listing", () => {
  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("filters, sort and page live in the URL and come back with the back button", async ({
    page,
  }) => {
    await page.goto("/products");
    const count = page.getByText(/^\d+ products?$/).first();
    await expect(count).toHaveText("137 products", READY);

    await page.getByRole("checkbox", { name: /^Smartphones/ }).check();
    await expect(page).toHaveURL(/category=smartphones/);
    await expect(count).toHaveText("16 products");
    await expect(page.getByRole("button", { name: "Remove filter: Smartphones" })).toBeVisible();

    await page.getByRole("combobox", { name: "Sort by" }).click();
    await page.getByRole("option", { name: "Price: low to high" }).click();
    await expect(page).toHaveURL(/sort=price-asc/);

    await page.getByRole("combobox", { name: "Per page" }).click();
    await page.getByRole("option", { name: "12", exact: true }).click();
    await expect(page).toHaveURL(/perPage=12/);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText("Showing 13–16 of 16")).toBeVisible();

    await page.locator("article h3 a").first().click();
    await expect(page).toHaveURL(/\/product\/\d+/);
    // Let the page (and its view transition) settle before going back.
    await expect(page.getByRole("region", { name: "Buy", exact: true })).toBeVisible(READY);
    await page.waitForTimeout(500);
    await page.goBack();
    await expect(page).toHaveURL(/category=smartphones/);
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText("Showing 13–16 of 16")).toBeVisible(READY);
    await expect(page.getByRole("checkbox", { name: /^Smartphones/ })).toBeChecked();

    await page.getByRole("button", { name: "Clear all" }).first().click();
    await expect(count).toHaveText("137 products");
    await expect(page).toHaveURL(/sort=price-asc/);
    await expect(page).not.toHaveURL(/category=/);
  });

  test("consumer facets: size and rating, with chips and structured data", async ({ page }) => {
    await page.goto("/category/mens-shirts");
    await expect(page.getByRole("heading", { level: 1, name: "Men's shirts" })).toBeVisible(READY);
    await expect(page.locator("main article").first()).toBeVisible(READY);
    await page.getByRole("checkbox", { name: /^Size M,/ }).check({ force: true });
    await expect(page).toHaveURL(/size=M/);
    await page.getByRole("radio", { name: /3 stars & up/ }).check();
    await expect(page).toHaveURL(/rating=3/);
    await expect(page.getByRole("button", { name: "Remove filter: Size M" })).toBeVisible();
    await page.getByRole("button", { name: "Remove filter: 3 stars & up" }).click();
    await expect(page).not.toHaveURL(/rating=/);
    await expect
      .poll(async () =>
        ((await jsonLd(page))?.["@graph"] as Array<{ "@type": string }> | undefined)?.map(
          (node) => node["@type"]
        )
      )
      .toEqual(["ItemList", "BreadcrumbList"]);
  });

  test("a misspelt search suggests the right word @mobile", async ({ page }) => {
    await page.goto("/search?q=lpatop");
    await expect(
      page.getByRole("heading", { level: 2, name: "No results for “lpatop”" })
    ).toBeVisible(READY);
    await expect(page.getByText(/Did you mean/)).toBeVisible();
    await page.getByRole("link", { name: "laptop", exact: true }).first().click();
    await expect(page).toHaveURL(/q=laptop/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("laptop");
    await expect(page.locator("article").first()).toBeVisible();
  });

  test("desktop switches between grid and list and remembers it", async ({ page }) => {
    await setPreferences(page, { catalogView: "grid" });
    await page.goto("/products");
    const list = page.getByRole("radio", { name: "List view" });
    await expect(page.getByRole("radio", { name: "Grid view" })).toHaveAttribute(
      "aria-checked",
      "true",
      READY
    );
    await list.click();
    await expect(list).toHaveAttribute("aria-checked", "true");
    await expect(page).toHaveURL(/view=list/);
    await page.goto("/category/laptops");
    await expect(page.getByRole("radio", { name: "List view" })).toHaveAttribute(
      "aria-checked",
      "true",
      READY
    );
  });

  test("phones always get the list and a filter sheet @mobile-only", async ({ page }) => {
    await setPreferences(page, { catalogView: "grid" });
    await page.goto("/products");
    await expect(page.locator("article").first()).toBeVisible(READY);
    await expect(page.getByRole("radio", { name: "Grid view" })).toHaveCount(0);
    await page.getByRole("button", { name: /^Filters/ }).click();
    const sheet = page.getByRole("dialog", { name: "Filters" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("checkbox", { name: /^Beauty/ }).check();
    await expect(page).toHaveURL(/category=beauty/);
    await sheet.getByRole("button", { name: /^Show \d+ products?$/ }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Filters (1)" })).toBeVisible();
  });

  test("collections load more products and keep the count in the URL", async ({ page }) => {
    await setPreferences(page, { pageSize: 12 });
    await page.goto("/bestsellers");
    await expect(page.getByText("#1", { exact: true }).first()).toBeVisible(READY);
    await expect(page.getByText("Showing 12 of 50 products").first()).toBeVisible();
    await page.getByRole("button", { name: "Load more" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText("Showing 24 of 50 products").first()).toBeVisible();
    await expect(page.locator("article")).toHaveCount(24);
  });

  test("deals show live flash sales with a running countdown", async ({ page }) => {
    await page.goto("/deals");
    await expect(page.getByRole("heading", { level: 1, name: "Deals" })).toBeVisible(READY);
    const clock = page.locator("main time").first();
    await expect(clock).toBeVisible();
    const before = await clock.textContent();
    await expect.poll(() => clock.textContent(), { timeout: 15_000 }).not.toBe(before);
  });
});
