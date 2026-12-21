import { acceptCookies, CUSTOMERS, expect, test } from "./support";
import { READY, jsonLd, signInAs } from "./discovery-support";

test.describe("discovery: home page", () => {
  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("shows campaigns, flash deals, categories and product rails @mobile", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("region", { name: "Featured campaigns" })).toBeVisible(READY);
    for (const name of [
      "Flash deals",
      "Shop by category",
      "Popular right now",
      "Today's deals",
      "Top brands",
    ])
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Read the journal/ })).toHaveAttribute(
      "href",
      "/blog"
    );
    await expect
      .poll(async () =>
        ((await jsonLd(page))?.["@graph"] as Array<{ "@type": string }> | undefined)?.map(
          (node) => node["@type"]
        )
      )
      .toEqual(["Organization", "WebSite"]);
  });

  test("the carousel can be paused and moved by hand", async ({ page }) => {
    await page.goto("/");
    const hero = page.getByRole("region", { name: "Featured campaigns" });
    await expect(hero).toBeVisible(READY);
    await hero.getByRole("button", { name: "Pause the slideshow" }).click();
    await expect(hero.getByRole("button", { name: "Play the slideshow" })).toBeVisible();
    const current = hero.locator("button[aria-current]");
    await hero.getByRole("button", { name: /^Show slide 1:/ }).click();
    await expect(current).toHaveAccessibleName(/^Show slide 1:/);
    await hero.getByRole("button", { name: "Next slide" }).click();
    await expect(current).toHaveAccessibleName(/^Show slide 2:/);
    await hero.getByRole("button", { name: "Previous slide" }).click();
    await expect(current).toHaveAccessibleName(/^Show slide 1:/);
    await hero.getByRole("button", { name: /^Show slide 3:/ }).click();
    await expect(current).toHaveAccessibleName(/^Show slide 3:/);
    // Only the visible slide can be reached.
    await expect(hero.getByRole("group", { name: "3 of 4" })).toBeVisible();
    await expect(hero.getByRole("group", { name: "1 of 4" })).toBeHidden();
  });

  test("welcomes signed-in customers back with their latest order", async ({ page }) => {
    await signInAs(page, CUSTOMERS.emma.email);
    await page.goto("/");
    const welcome = page.getByRole("region", { name: "Welcome back, Emma" });
    await expect(welcome).toBeVisible(READY);
    const order = welcome.getByRole("link", { name: /Order ORD-SEED-1005/ });
    await expect(order).toHaveAttribute("href", "/account/orders/ORD-SEED-1005");
    await expect(order).toContainText("Ready to collect");
  });
});
