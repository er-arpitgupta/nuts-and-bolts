import { acceptCookies, CUSTOMERS, expect, test } from "./support";
import { READY, continueTo, fillCart, placeOrder, signInAs } from "./checkout-support";

test.describe("checkout: signed-in customers", () => {
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
    await signInAs(page, CUSTOMERS.emma.email);
  });

  test("Emma collects in store and pays part of the order with Rewards points", async ({
    page,
  }) => {
    await fillCart(page, [{ productId: 6 }]);
    await page.goto("/checkout");
    const main = page.getByRole("main");
    await expect(main.getByText("Signed in as Emma Wilson")).toBeVisible(READY);
    await expect(main.getByRole("textbox", { name: "Email" })).toHaveValue(CUSTOMERS.emma.email);
    await continueTo(page, "Delivery", "Delivery method");

    await main.getByRole("radio", { name: /Click & collect/ }).check();
    const branches = main.getByRole("region", { name: "Collection branch" });
    await branches.getByRole("radio").first().check();
    // Her default address is the billing address.
    await expect(main.getByRole("radio", { name: /Home/ })).toBeChecked();
    await continueTo(page, "Payment", "Payment");

    // Cash on delivery isn't offered for click & collect; her default card is preselected.
    await expect(main.getByRole("radio", { name: /Cash on delivery/ })).toBeDisabled();
    await expect(main.getByRole("radio", { name: /Visa •••• 4242/ })).toBeChecked();
    await main.getByRole("button", { name: /^Use [\d,]+$/ }).click();
    const summary = page.getByRole("complementary", { name: "Order summary" });
    await expect(summary.getByText(/^[\d,]+ points$/)).toBeVisible();
    await continueTo(page, "Review", "Review your order");

    const review = main.getByRole("region", { name: "Review your order" });
    await expect(review.getByText("Click & collect")).toBeVisible();
    await expect(review.getByText(/[\d,]+ points/)).toBeVisible();
    await expect(review.getByText(/You'll earn \d+ Rewards points/)).toBeVisible();

    const number = await placeOrder(page);
    await expect(page.getByRole("heading", { level: 1, name: "Thank you, Emma!" })).toBeVisible(
      READY
    );
    await expect(page.getByText("Collect from")).toBeVisible();
    await expect(page.getByText(/^\+\d+ Rewards points added to your balance$/)).toBeVisible();

    // The order is in her account, with the points it used.
    await page.goto("/account/orders");
    await expect(page.getByRole("link", { name: new RegExp(number) }).first()).toBeVisible(READY);
    await page.goto("/account/loyalty");
    await expect(page.getByText(new RegExp(`${number}`)).first()).toBeVisible(READY);
  });

  test("a large card payment asks for 3-D Secure before the order is placed", async ({ page }) => {
    await fillCart(page, [{ productId: 7, quantity: 5 }]);
    // Emma's details, address and default card are complete, so the review opens directly.
    await page.goto("/checkout?step=review");
    await expect(page.getByRole("heading", { name: "Review your order" })).toBeVisible(READY);

    await page.getByRole("checkbox", { name: /I agree to the terms of sale/ }).check();
    await page.getByRole("button", { name: /^Place order/ }).click();
    const challenge = page.getByRole("dialog", { name: "Confirm it's you" });
    await expect(challenge).toBeVisible();
    await challenge.getByLabel("Code from your banking app").fill("000000");
    await challenge.getByRole("button", { name: "Confirm payment" }).click();
    await expect(challenge.getByText("That code isn't right. Try again.")).toBeVisible();
    await challenge.getByLabel("Code from your banking app").fill("123456");
    await challenge.getByRole("button", { name: "Confirm payment" }).click();

    await expect(page).toHaveURL(/\/checkout\/confirmation\/ORD-/, READY);
    await expect(page.getByRole("heading", { level: 1, name: "Thank you, Emma!" })).toBeVisible(
      READY
    );
    await expect(page.getByText("Visa •••• 4242").first()).toBeVisible();
  });
});
