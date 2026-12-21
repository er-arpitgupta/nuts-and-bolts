import type { Page } from "@playwright/test";
import { acceptCookies, expect, PREFIX, test } from "./support";
import { READY, openShop } from "./checkout-support";

/** Saves products to the device's wishlist (as the wishlist store keeps them). */
async function fillWishlist(page: Page, items: Array<{ productId: number; priceAtAdd: number }>) {
  await page.evaluate(
    ({ key, entries }) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          state: {
            items: entries.map((entry) => ({
              ...entry,
              variantId: null,
              addedAt: new Date().toISOString(),
            })),
          },
          version: 1,
        })
      ),
    { key: `${PREFIX}wishlist`, entries: items }
  );
}

test.describe("checkout: wishlist", () => {
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
    await openShop(page);
  });

  test("a guest shares the wishlist and a friend adds everything to their cart", async ({
    page,
  }) => {
    await fillWishlist(page, [
      { productId: 6, priceAtAdd: 59.99 },
      { productId: 7, priceAtAdd: 107.89 },
    ]);
    await page.goto("/wishlist");
    await expect(page.getByRole("heading", { level: 1, name: "Wishlist" })).toBeVisible(READY);
    await expect(page.getByText("2 saved items")).toBeVisible();
    // CK One got cheaper since it was saved.
    await expect(page.getByText("Price drop: was $59.99 when you saved it")).toBeVisible();

    await page.getByRole("button", { name: "Share wishlist" }).click();
    const dialog = page.getByRole("dialog", { name: "Share your wishlist" });
    const link = await dialog.getByLabel("Wishlist link").inputValue();
    expect(link).toMatch(/\/wishlist\/shared\/[\w-]+$/);

    // The friend's device has its own (empty) wishlist: the link alone carries the list.
    await page.evaluate((key) => localStorage.removeItem(key), `${PREFIX}wishlist`);
    await page.goto(new URL(link).pathname);
    await expect(page.getByRole("heading", { level: 1, name: "A shared wishlist" })).toBeVisible(
      READY
    );
    await expect(page.getByText("2 products someone picked for you")).toBeVisible();
    await page.getByRole("button", { name: "Add all to cart" }).click();
    await expect(page.getByText("2 items added to your cart").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Cart, 2 items" })).toBeVisible();
  });

  test("an item with colours asks for one before it moves to the cart", async ({ page }) => {
    await fillWishlist(page, [{ productId: 100, priceAtAdd: 129.99 }]);
    await page.goto("/wishlist");
    await page.getByRole("button", { name: "Choose options: Apple Airpods" }).click(READY);
    const dialog = page.getByRole("dialog", { name: "Choose options" });
    await expect(dialog.getByRole("radio").first()).toBeChecked();
    await dialog.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByText("Moved to your cart").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your wishlist is empty" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Cart, 1 item" })).toBeVisible();
  });
});
