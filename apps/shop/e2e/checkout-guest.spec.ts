import { acceptCookies, expect, test } from "./support";
import {
  READY,
  continueTo,
  fillCart,
  fillTestCard,
  openShop,
  placeOrder,
} from "./checkout-support";

test.describe("checkout: guests", () => {
  // Whole journeys (cart, four steps, confirmation) need more than the default on a busy machine.
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
    await openShop(page);
  });

  test("a guest pays by card with a promo code and sees the confirmation", async ({ page }) => {
    await fillCart(page, [{ productId: 7 }]);
    await page.goto("/cart");
    await expect(page.getByRole("heading", { level: 1, name: "Your cart" })).toBeVisible(READY);
    const summary = page.getByRole("complementary", { name: "Order summary" });
    const promo = summary.getByLabel("Promo code");

    // Codes are checked against the cart: the reason is shown right away.
    await promo.fill("save20");
    await summary.getByRole("button", { name: "Apply" }).click();
    await expect(summary.getByRole("alert")).toHaveText("Spend $150.00 or more to use SAVE20.");
    await promo.fill("welcome10");
    await summary.getByRole("button", { name: "Apply" }).click();
    await expect(summary.getByRole("button", { name: "Remove code WELCOME10" })).toBeVisible();
    await expect(summary.getByText("Discounts", { exact: true })).toBeVisible();
    await summary.getByRole("button", { name: "Go to checkout" }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Checkout" })).toBeVisible(READY);
    const main = page.getByRole("main");
    await main.getByRole("textbox", { name: "Email" }).fill("alex.guest@example.com");
    await continueTo(page, "Delivery", "Delivery method");

    // Missing fields are listed and the first one gets the focus.
    await page.getByRole("button", { name: "Continue to Payment" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Contact name" }).first()).toBeVisible();
    await expect(main.getByLabel("Contact name")).toBeFocused();

    await main.getByLabel("Contact name").fill("Alex Morgan");
    await main.getByRole("combobox", { name: "Street address" }).fill("350 5th");
    await page.getByRole("option", { name: /350 5th Ave/ }).click();
    await expect(main.getByLabel("Postal code")).toHaveValue("10118");
    await expect(main.getByRole("combobox", { name: "City" })).toHaveValue("New York");
    await continueTo(page, "Payment", "Payment");

    await fillTestCard(page);
    await continueTo(page, "Review", "Review your order");
    const review = main.getByRole("region", { name: "Review your order" });
    await expect(review.getByText("Visa •••• 4242")).toBeVisible();
    await expect(review.getByText(/350 5th Ave/)).toBeVisible();

    const number = await placeOrder(page);
    await expect(page.getByRole("heading", { level: 1, name: "Thank you, Alex!" })).toBeVisible(
      READY
    );
    await expect(page.getByText(number).first()).toBeVisible();
    await expect(page.getByText("alex.guest@example.com").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Save your details for next time" })
    ).toBeVisible();

    // The cart is empty afterwards.
    await page.goto("/cart");
    await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible(READY);
  });

  test("a cart left alone for a day gets a reminder that leads back to it", async ({ page }) => {
    await fillCart(page, [{ productId: 6 }], {
      updatedAt: new Date(Date.now() - 2 * 86_400_000),
    });
    await page.goto("/");
    await expect(page.getByText("Still thinking it over?")).toBeVisible(READY);
    await page.getByRole("button", { name: "View cart" }).click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByRole("link", { name: "Calvin Klein CK One" }).first()).toBeVisible(
      READY
    );
  });

  test("a guest pays later with Klarna in four interest-free payments", async ({ page }) => {
    await fillCart(page, [{ productId: 7 }]);
    await page.goto("/checkout");
    const main = page.getByRole("main");
    await main.getByRole("textbox", { name: "Email" }).fill("klarna.fan@example.com");
    await continueTo(page, "Delivery", "Delivery method");
    await main.getByLabel("Contact name").fill("Sam Lee");
    await main.getByRole("combobox", { name: "Street address" }).fill("1801 S Congress");
    await page.getByRole("option", { name: /1801 S Congress Ave/ }).click();
    await continueTo(page, "Payment", "Payment");

    await main.getByRole("radio", { name: /Klarna/ }).check();
    const schedule = main.getByRole("list", { name: "Payment schedule" });
    await expect(schedule.getByRole("listitem")).toHaveCount(4);
    await expect(main.getByText(/^4 interest-free payments of \$/).first()).toBeVisible();
    // Local methods are only offered where they work.
    await expect(main.getByRole("radio", { name: /UPI/ })).toHaveCount(0);
    await continueTo(page, "Review", "Review your order");
    const review = main.getByRole("region", { name: "Review your order" });
    await expect(review.getByText(/^4 interest-free payments of \$/)).toBeVisible();

    await placeOrder(page);
    await expect(page.getByRole("heading", { level: 1, name: /^Thank you, Sam/ })).toBeVisible(
      READY
    );
    await expect(page.getByText("Klarna · Pay in 4").first()).toBeVisible();
  });
});
