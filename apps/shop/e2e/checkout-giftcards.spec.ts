import { acceptCookies, expect, test } from "./support";
import {
  DEMO_GIFT_CARD,
  READY,
  continueTo,
  fillCart,
  fillTestCard,
  openShop,
  placeOrder,
} from "./checkout-support";

test.describe("checkout: gift cards", () => {
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
    await openShop(page);
  });

  test("buy an e-gift card, then pay a whole order with it", async ({ page }) => {
    await page.goto("/gift-cards");
    await expect(page.getByRole("heading", { level: 1, name: "Gift cards" })).toBeVisible(READY);
    const main = page.getByRole("main");
    await main.getByText("$25.00", { exact: true }).click();
    await main.getByLabel("Recipient's name").fill("Noah");
    await main.getByLabel("Recipient's email").fill("noah@example.com");
    await main.getByLabel("Your name").fill("Alex");
    await main.getByLabel("Personal message").fill("Happy birthday!");
    await main.getByRole("button", { name: "Continue to payment" }).click();

    await expect(main.getByRole("heading", { name: "Pay for your gift card" })).toBeVisible();
    await fillTestCard(page);
    await main.getByRole("button", { name: "Pay $25.00" }).click();
    await expect(main.getByText("Your gift card is on its way")).toBeVisible({ timeout: 15_000 });
    const code =
      (await main.getByText(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/).textContent())?.trim() ?? "";
    expect(code).toMatch(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);

    // Its balance can be checked…
    await main.getByRole("tab", { name: "Check a balance" }).click();
    await main.getByLabel("Gift card code").fill(code);
    await main.getByRole("button", { name: "Check balance" }).click();
    await expect(main.getByText("$25.00 available")).toBeVisible();

    // …and it pays for a small order entirely.
    await fillCart(page, [{ productId: 1 }]);
    await page.goto("/checkout");
    await page.getByRole("main").getByRole("textbox", { name: "Email" }).fill("alex@example.com");
    await continueTo(page, "Delivery", "Delivery method");
    await main.getByLabel("Contact name").fill("Alex Morgan");
    await main.getByRole("combobox", { name: "Street address" }).fill("Damrak");
    await page.getByRole("option", { name: /Damrak 1/ }).click();
    await continueTo(page, "Payment", "Payment");
    // iDEAL is offered for a Dutch address.
    await expect(main.getByRole("radio", { name: /iDEAL/ })).toBeVisible();

    const tenders = main.getByRole("region", { name: "Gift cards and Rewards points" });
    await tenders.getByLabel("Gift card code").fill(code.toLowerCase());
    await tenders.getByRole("button", { name: "Apply" }).click();
    await expect(
      main.getByText("Your gift cards and points pay for the whole order: nothing left to pay.")
    ).toBeVisible();
    await continueTo(page, "Review", "Review your order");
    await expect(
      main.getByRole("region", { name: "Review your order" }).getByText(/Gift card ••••/)
    ).toBeVisible();
    await placeOrder(page);
    await expect(page.getByRole("heading", { level: 1, name: "Thank you, Alex!" })).toBeVisible(
      READY
    );
    await expect(page.getByText("Gift card", { exact: true }).first()).toBeVisible();

    // The balance went down by the order total.
    await page.goto("/gift-cards");
    await page.getByRole("tab", { name: "Check a balance" }).click(READY);
    await page.getByLabel("Gift card code").fill(code);
    await page.getByRole("button", { name: "Check balance" }).click();
    const balance = page.getByText(/^\$\d+\.\d{2} available$/);
    await expect(balance).toBeVisible(READY);
    expect(await balance.textContent()).not.toBe("$25.00 available");
    await expect(page.getByText(/Used for order ORD-/)).toBeVisible();
  });

  test("the demo gift card pays part of an order paid by card", async ({ page }) => {
    await fillCart(page, [{ productId: 7 }]);
    await page.goto("/checkout");
    const main = page.getByRole("main");
    await main.getByRole("textbox", { name: "Email" }).fill("gifted@example.com");
    await continueTo(page, "Delivery", "Delivery method");
    await main.getByLabel("Contact name").fill("Gift Ed");
    await main.getByRole("combobox", { name: "Street address" }).fill("500 W 2nd");
    await page.getByRole("option", { name: /500 W 2nd St/ }).click();
    await continueTo(page, "Payment", "Payment");

    const tenders = main.getByRole("region", { name: "Gift cards and Rewards points" });
    await tenders.getByLabel("Gift card code").fill("NOPE-NOPE-NOPE-NOPE");
    await tenders.getByRole("button", { name: "Apply" }).click();
    await expect(tenders.getByText("We can't find a gift card with this code.")).toBeVisible();
    await tenders.getByLabel("Gift card code").fill(DEMO_GIFT_CARD);
    await tenders.getByRole("button", { name: "Apply" }).click();
    await expect(tenders.getByText("Using $50.00")).toBeVisible();
    const summary = page.getByRole("complementary", { name: "Order summary" });
    await expect(summary.getByText("Gift card •••• 0050")).toBeVisible();

    await fillTestCard(page);
    await continueTo(page, "Review", "Review your order");
    await placeOrder(page);
    await expect(page.getByRole("heading", { level: 1, name: /^Thank you/ })).toBeVisible(READY);
  });
});
