import { acceptCookies, CUSTOMERS, expect, test } from "./support";
import {
  READY,
  continueTo,
  fillCart,
  fillTestCard,
  openShop,
  placeOrder,
  signInAs,
} from "./checkout-support";

test.describe("checkout: account area", () => {
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("every account page opens for Emma with her data", async ({ page }) => {
    await signInAs(page, CUSTOMERS.emma.email);
    const pages: Array<[string, string]> = [
      ["/account/orders", "Orders"],
      ["/account/returns", "Returns"],
      ["/account/subscriptions", "Subscriptions"],
      ["/account/loyalty", "Rewards"],
      ["/account/addresses", "Addresses"],
      ["/account/payments", "Payment methods"],
      ["/account/profile", "Profile & security"],
      ["/account/notifications", "Notifications"],
      ["/account/preferences", "Preferences"],
      ["/account/privacy", "Privacy & data"],
    ];
    for (const [path, title] of pages) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible(READY);
    }

    // Saved cards keep only the brand, last digits and expiry.
    await page.goto("/account/payments");
    await expect(page.getByText("Visa •••• 4242")).toBeVisible(READY);
    await expect(page.getByText("Mastercard •••• 4444")).toBeVisible();

    // Rewards: Silver with the seeded ledger and her referral code.
    await page.goto("/account/loyalty");
    await expect(page.getByText("Silver").first()).toBeVisible(READY);
    await expect(page.getByText("Referral bonus: Liam placed a first order")).toBeVisible();

    // Her monthly body wash can skip a delivery.
    await page.goto("/account/subscriptions");
    await page.getByRole("button", { name: "Skip next delivery" }).first().click(READY);
    await expect(page.getByText(/^Delivery skipped\. Next one: /).first()).toBeVisible();

    // Download my data.
    await page.goto("/account/privacy");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download my data" }).click(READY);
    expect((await download).suggestedFilename()).toMatch(/\.json$/);
  });

  test("next-day delivery asks for a day and a time window", async ({ page }) => {
    await signInAs(page, CUSTOMERS.emma.email);
    await fillCart(page, [{ productId: 6 }]);
    await page.goto("/checkout?step=delivery");
    const main = page.getByRole("main");
    await main.getByRole("radio", { name: /Next-day delivery/ }).check(READY);
    await page.getByRole("button", { name: "Continue to Payment" }).click();
    await expect(page.getByText("Choose a delivery day.").first()).toBeVisible();

    const days = main.getByRole("group", { name: "Delivery day" });
    await days.locator("label").first().click();
    const windows = main.getByRole("group", { name: "Time window" });
    await windows.locator("label").first().click();
    await continueTo(page, "Payment", "Payment");
    await continueTo(page, "Review", "Review your order");
    await expect(
      main.getByRole("region", { name: "Review your order" }).getByText("Next-day delivery")
    ).toBeVisible();
  });

  test("a guest creates an account from the confirmation page", async ({ page }) => {
    await openShop(page);
    await fillCart(page, [{ productId: 1 }]);
    await page.goto("/checkout");
    const main = page.getByRole("main");
    await main.getByRole("textbox", { name: "Email" }).fill("new.friend@example.com", READY);
    await continueTo(page, "Delivery", "Delivery method");
    await main.getByLabel("Contact name").fill("Nina Park");
    await main.getByRole("combobox", { name: "Street address" }).fill("233 S Wacker");
    await page.getByRole("option", { name: /233 S Wacker Dr/ }).click();
    await continueTo(page, "Payment", "Payment");
    await fillTestCard(page, "Nina Park");
    await continueTo(page, "Review", "Review your order");
    const number = await placeOrder(page);

    await page.getByRole("textbox", { name: "Password" }).fill("Welcome2026", READY);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(
      page.getByText("Your account is ready and this order is saved in it.").first()
    ).toBeVisible(READY);
    await page.goto("/account/orders");
    await expect(page.getByRole("link", { name: new RegExp(number) }).first()).toBeVisible(READY);
  });

  test("a forgotten password is reset with an emailed code", async ({ page }) => {
    await openShop(page);
    await page.goto("/forgot-password");
    const main = page.getByRole("main");
    await main.getByRole("textbox", { name: "Email" }).fill(CUSTOMERS.liam.email, READY);
    await main.getByRole("button", { name: "Send code" }).click();
    const toast = page.getByText(/^Demo: your code is \d{6}$/);
    await expect(toast).toBeVisible(READY);
    const code = /\d{6}/.exec((await toast.textContent()) ?? "")?.[0] ?? "";
    await main.getByRole("textbox", { name: "6-digit code" }).fill(code);
    await main.getByRole("textbox", { name: "New password", exact: true }).fill("Brandnew123");
    await main.getByRole("textbox", { name: "Confirm new password" }).fill("Brandnew123");
    await main.getByRole("button", { name: "Set new password" }).click();
    await expect(
      page.getByText("Your password was changed. Sign in with your new password.").first()
    ).toBeVisible(READY);

    await page.goto("/login");
    await page.getByRole("main").getByRole("textbox", { name: "Email" }).fill(CUSTOMERS.liam.email);
    await page.getByRole("main").getByRole("textbox", { name: "Password" }).fill("Brandnew123");
    await page.getByRole("main").getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Welcome back, Liam!")).toBeVisible(READY);
  });
});
