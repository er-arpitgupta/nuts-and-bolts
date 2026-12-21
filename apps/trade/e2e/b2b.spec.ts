import { expect, signIn, test, USERS } from "./support";

test.describe("B2B buying tools", () => {
  test("quick order validates pasted SKUs and adds the valid lines to the cart", async ({
    page,
  }) => {
    await signIn(page, USERS.buyer);
    await page.goto("/quick-order");
    await page.getByRole("tab", { name: "Paste list" }).click();
    await page
      .getByLabel("SKUs and quantities")
      .fill("MOB-APP-APP-100, 10\nkit-brd-bla-050 1\nNOPE-404, 3");
    await expect(page.getByText("SKU not found")).toBeVisible();
    await expect(page.getByText("Raised to the minimum order of 40")).toBeVisible();
    await page.getByRole("button", { name: "Add 2 lines to cart" }).click();
    await expect(page.getByRole("dialog", { name: "Your cart" })).toBeVisible();
    await expect(
      page.getByRole("dialog", { name: "Your cart" }).getByText("Apple Airpods")
    ).toBeVisible();
  });

  test("a quote goes from request to seller price to a locked cart line", async ({ page }) => {
    await signIn(page, USERS.buyer);
    await page.goto("/account/quotes/new?product=152&qty=20");
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page).toHaveURL(/\/account\/quotes\/qte_/);
    const quoteUrl = page.url();

    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await signIn(page, USERS.operator);
    await page.goto(quoteUrl);
    await page.getByLabel(/Quoted unit price for Tennis Racket/).fill("39.5");
    await page.getByRole("button", { name: "Send quote" }).click();
    await expect(page.getByText("Quote ready").first()).toBeVisible();

    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await signIn(page, USERS.buyer);
    await page.goto(quoteUrl);
    await page.getByRole("button", { name: "Accept and add to cart" }).click();
    await expect(page.getByText("Quote accepted. The products are in your cart.")).toBeVisible();
    await page.goto("/cart");
    await expect(page.getByText(/Quoted price/).first()).toBeVisible();
  });

  test("products can be compared side by side", async ({ page }) => {
    await page.goto("/products?category=laptops");
    const toggles = page.getByRole("checkbox", { name: /^Compare:/ });
    await toggles.nth(0).check();
    await toggles.nth(1).check();
    await page
      .getByRole("complementary", { name: "Compare products" })
      .getByRole("link", { name: /Compare/ })
      .click();
    await expect(page).toHaveURL(/\/compare/);
    await expect(page.getByRole("heading", { level: 1, name: "Compare products" })).toBeVisible();
  });
});

test.describe("requisition lists (favourites included)", () => {
  test("the old favourites page opens the requisition lists", async ({ page }) => {
    await signIn(page, USERS.buyer);
    await page.goto("/favorites");
    await expect(page).toHaveURL(/\/account\/lists$/);
    await expect(page.getByRole("link", { name: "Favourites", exact: true })).toBeVisible();
  });

  test("“Save to list” on a product card adds it to a requisition list @mobile", async ({
    page,
  }) => {
    await signIn(page, USERS.buyer);
    await page.goto("/products?category=groceries");
    const save = page.getByRole("button", { name: /^Save .+ to a list$/ }).first();
    const product = (await save.getAttribute("aria-label"))!.replace(/^Save (.+) to a list$/, "$1");
    await save.click();
    const dialog = page.getByRole("dialog", { name: "Add to requisition list" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("radio", { name: /Favourites/ }).check();
    await dialog.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Added to “Favourites”")).toBeVisible();
    await expect(
      page
        .getByRole("button", { name: `${product} is in your lists. Save it to another list` })
        .first()
    ).toBeVisible();
  });

  test("guests are asked to sign in before saving to a list", async ({ page }) => {
    await page.goto("/products?category=groceries");
    await page
      .getByRole("button", { name: /^Save .+ to a list$/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/login\?redirect=/);
  });
});
