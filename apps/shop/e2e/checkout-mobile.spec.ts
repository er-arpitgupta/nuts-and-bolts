import { acceptCookies, expect, test } from "./support";
import { READY, fillCart, openShop, placeOrder } from "./checkout-support";

test.describe("checkout on a phone", () => {
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
    await openShop(page);
  });

  test("a guest checks out with Apple Pay from the cart @mobile", async ({ page }, testInfo) => {
    const phone = testInfo.project.name === "mobile";
    await fillCart(page, [{ productId: 6 }, { productId: 1, quantity: 2 }]);
    await page.goto("/cart");
    await expect(page.getByRole("heading", { level: 1, name: "Your cart" })).toBeVisible(READY);

    // Removing a line can be undone.
    await page
      .getByRole("button", { name: "Remove Essence Mascara Lash Princess from your cart" })
      .click();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(
      page.getByRole("link", { name: "Essence Mascara Lash Princess" }).first()
    ).toBeVisible();

    if (phone) {
      // The checkout button stays at the bottom of the screen on phones.
      await page.getByRole("link", { name: /^Checkout · \$/ }).click();
    } else {
      await page.getByRole("button", { name: "Go to checkout" }).click();
    }
    await expect(page.getByRole("heading", { level: 1, name: "Checkout" })).toBeVisible(READY);
    if (phone) {
      // The order summary folds away above the form on small screens.
      await page.getByText("Show order summary").click();
      await expect(
        page.getByRole("list", { name: "Items in your order" }).getByRole("listitem")
      ).toHaveCount(2);
    }

    await page.getByRole("button", { name: "Check out with Apple Pay" }).click();
    const sheet = page.getByRole("dialog", { name: /Apple Pay/ });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: "Continue with Apple Pay" }).click();

    const review = page.getByRole("region", { name: "Review your order" });
    await expect(review).toBeVisible(READY);
    await expect(review.getByText("Apple Pay")).toBeVisible();
    await expect(page.getByText("Step 4 of 4: Review")).toBeAttached();
    await placeOrder(page);
    await expect(page.getByRole("heading", { level: 1, name: /^Thank you/ })).toBeVisible(READY);
    await expect(page.getByText("Apple Pay").first()).toBeVisible();
  });
});
