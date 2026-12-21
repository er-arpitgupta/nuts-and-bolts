import { expect, signIn, test, TRADE_PRODUCTS, USERS } from "./support";

const SHOP_URL = "https://nuts-and-bolts-shop.netlify.app";

test.describe("catalogue browsing", () => {
  test("home page shows the hero, departments and product rails", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Wholesale supplies");
    await expect(page.getByRole("heading", { name: "Shop by category" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Volume deals" })).toBeVisible();
    // Guests see what trade buyers order most (there are no ratings in the trade store).
    await expect(page.getByRole("heading", { name: "Popular with trade buyers" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Top rated/i })).toHaveCount(0);
  });

  test("signed-in buyers see what their company re-orders most", async ({ page }) => {
    await signIn(page, USERS.buyer);
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Frequently re-ordered by your company" })
    ).toBeVisible();
  });

  test("filters, sort and page live in the URL and are restored when coming back @mobile", async ({
    page,
  }) => {
    await page.goto("/products");
    // The API returns every product; the trade storefront lists the categories it sells.
    await expect(
      page.getByText(`${TRADE_PRODUCTS.length} products`, { exact: true }).first()
    ).toBeVisible();

    await page.getByRole("combobox", { name: /Sort by/i }).click();
    await page.getByRole("option", { name: "Name: A to Z" }).click();
    await expect(page).toHaveURL(/sort=name/);

    await page.getByRole("button", { name: "Next" }).first().click();
    await expect(page).toHaveURL(/page=2/);

    // Leave the list through a product, then come back through the breadcrumb (a plain link).
    await page.locator("article h3 a").first().click();
    await expect(page).toHaveURL(/\/product\/\d+/);
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Products" })
      .click();
    await expect(page).toHaveURL(/sort=name/);
    await expect(page).toHaveURL(/page=2/);
  });

  test("category filter narrows results and shows a removable chip", async ({ page }) => {
    await page.goto("/products");
    await page.getByRole("checkbox", { name: /^Smartphones/ }).check();
    await expect(page).toHaveURL(/category=smartphones/);
    await expect(page.getByText("16 products", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /Remove filter: Smartphones/ }).click();
    await expect(page).not.toHaveURL(/category=/);
  });

  test("search suggestions open a product page with volume pricing", async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("combobox", { name: "Search products" }).first();
    await search.fill("airpods");
    await page
      .getByRole("option", { name: /Apple Airpods/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/product\/100\/apple-airpods/);
    await expect(page.getByRole("heading", { level: 1, name: "Apple Airpods" })).toBeVisible();
    // Guests see that prices need an account.
    await expect(page.getByRole("link", { name: /Sign in for price/ }).first()).toBeVisible();
  });

  test("Enter in the search box opens the results page", async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("combobox", { name: "Search products" }).first();
    await search.fill("laptop");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=laptop/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("laptop");
  });

  test("a wrong product slug is replaced by the canonical URL", async ({ page }) => {
    await page.goto("/product/100/wrong-slug");
    await expect(page).toHaveURL(/\/product\/100\/apple-airpods$/);
  });

  test("products both storefronts sell are indexed on the Shop, trade-only ones here", async ({
    page,
  }) => {
    await page.goto("/product/100/apple-airpods");
    await expect(page.getByRole("heading", { level: 1, name: "Apple Airpods" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow"
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SHOP_URL}/product/100/apple-airpods`
    );

    await page.goto("/product/50/black-whisk");
    await expect(page.getByRole("heading", { level: 1, name: "Black Whisk" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /^http:\/\/localhost:\d+\/product\/50\/black-whisk$/
    );
  });

  test("consumer-only products are not sold in the trade store", async ({ page }) => {
    await page.goto("/product/1/essence-mascara-lash-princess");
    await expect(page.getByRole("heading", { level: 1, name: "Product not found" })).toBeVisible();
    await page.goto("/products");
    await expect(page.getByRole("checkbox", { name: /^Beauty/ })).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: /^Groceries/ })).toBeVisible();
  });

  test("unknown pages show the not-found page", async ({ page }) => {
    await page.goto("/no-such-page");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  });

  test("phones always get the list layout and a filter sheet @mobile-only", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByRole("radio", { name: "Grid view" })).toHaveCount(0);
    await page.getByRole("button", { name: /^Filters/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("desktop can switch between grid and list layout", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile");
    await page.goto("/products");
    await page.getByRole("radio", { name: "List view" }).click();
    await expect(page.getByRole("radio", { name: "List view" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    await page.reload();
    await expect(page.getByRole("radio", { name: "List view" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });
});
