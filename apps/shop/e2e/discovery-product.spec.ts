import { acceptCookies, expect, test } from "./support";
import { READY, jsonLd } from "./discovery-support";

test.describe("discovery: product page", () => {
  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("asks for a size, keeps the variant in the URL and adds it to the cart @mobile", async ({
    page,
  }) => {
    await page.goto("/product/85/man-plaid-shirt");
    await expect(page.getByRole("heading", { level: 1, name: "Man Plaid Shirt" })).toBeVisible(
      READY
    );
    const buyBox = page.getByRole("region", { name: "Buy", exact: true });
    await buyBox.getByRole("button", { name: "Add to cart" }).click();
    await expect(buyBox.getByRole("alert")).toHaveText("Choose a size.");

    // The size buttons are labels around visually hidden radios: click the visible button.
    await buyBox
      .locator("label")
      .filter({ has: page.getByRole("radio", { name: "M", exact: true }) })
      .click();
    await expect(buyBox.getByRole("radio", { name: "M", exact: true })).toBeChecked();
    await expect(buyBox.getByRole("alert")).toHaveCount(0);
    await expect(page).toHaveURL(/variant=85%3A[a-z]+%3AM/);
    await buyBox.getByRole("button", { name: "Add to cart" }).click();
    const cart = page.getByRole("dialog", { name: /Your cart/ });
    await expect(cart).toBeVisible();
    await expect(cart).toContainText("Man Plaid Shirt");

    await page.reload();
    await expect(
      page.getByRole("region", { name: "Buy", exact: true }).getByRole("radio", {
        name: "M",
        exact: true,
      })
    ).toBeChecked(READY);
  });

  test("shows structured data, specifications and the size guide", async ({ page }) => {
    await page.goto("/product/88/nike-air-jordan-1-red-and-black");
    await expect.poll(async () => (await jsonLd(page))?.["@type"], READY).toBe("Product");
    expect(await jsonLd(page)).toMatchObject({
      sku: expect.any(String),
      offers: { "@type": "Offer", priceCurrency: "USD" },
      aggregateRating: { bestRating: 5 },
    });
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/product\/88\/nike-air-jordan-1-red-and-black$/
    );

    await page.getByRole("button", { name: "Size guide" }).click();
    const guide = page.getByRole("dialog", { name: "Size guide" });
    await expect(guide.getByRole("table", { name: "Shoe size conversion" })).toBeVisible();
    await guide.getByLabel(/Your foot length/).fill("25.4");
    await expect(guide.getByText("We suggest size 40.")).toBeVisible();
    await guide.getByRole("button", { name: "Close dialog" }).click();
    await expect(guide).toBeHidden();

    await page.getByRole("tab", { name: "Specifications" }).click();
    await expect(page.getByRole("tabpanel")).toContainText("SKU");
  });

  test("sold-out colours offer a back-in-stock alert", async ({ page }) => {
    await page.goto("/product/100/apple-airpods");
    const buyBox = page.getByRole("region", { name: "Buy", exact: true });
    await expect(buyBox).toBeVisible(READY);
    await buyBox.getByRole("radio", { name: "Red, Sold out" }).check({ force: true });
    await expect(buyBox.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
    const form = buyBox.getByRole("form", { name: "Red is sold out" });
    await form.getByLabel("Email address").fill("shopper@example.com");
    await form.getByRole("button", { name: "Notify me" }).click();
    await expect(
      buyBox.getByText("We'll email shopper@example.com as soon as it's back.")
    ).toBeVisible();
  });

  test("shoppers can write a review that waits for moderation", async ({ page }) => {
    await page.goto("/product/100/apple-airpods#reviews");
    await expect(page.getByRole("tab", { name: /Reviews/ })).toHaveAttribute(
      "aria-selected",
      "true",
      READY
    );
    await page.getByRole("button", { name: "Write a review" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Write a review" });
    await dialog.getByRole("button", { name: "Submit review" }).click();
    await expect(dialog.getByText("Choose a star rating.")).toBeVisible();

    await dialog.getByRole("radio", { name: "5 stars" }).check({ force: true });
    await dialog.getByLabel(/^Title/).fill("Great little earbuds");
    await dialog
      .getByLabel(/^Your review/)
      .fill("Crisp sound, quick pairing and the case lasts all week.");
    await dialog.getByLabel(/^Display name/).fill("Sam");
    await dialog.getByRole("button", { name: "Submit review" }).click();
    await expect(dialog.getByRole("status")).toContainText("published after moderation");
  });

  test("quick view adds a product to the cart from the listing", async ({ page }) => {
    await page.goto("/products");
    const card = page
      .locator("article")
      .filter({ has: page.getByRole("button", { name: /^Add to cart: .+$/ }) })
      .first();
    await expect(card).toBeVisible(READY);
    const name = (await card.locator("h3").textContent())!.trim();
    await card.hover();
    await card
      .getByRole("button", { name: `Quick view: ${name}` })
      .first()
      .click();
    const dialog = page.getByRole("dialog", { name });
    await expect(dialog).toBeVisible(READY);
    await expect(dialog.getByRole("link", { name: "View full details" })).toBeVisible();
    await dialog.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("dialog", { name: /Your cart/ })).toContainText(name);
  });
});
