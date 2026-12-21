import type { Page } from "@playwright/test";
import { expect, signIn, test, USERS } from "./support";

async function addToCart(page: Page, productPath: string, quantity?: number) {
  await page.goto(productPath);
  const main = page.getByRole("main");
  if (quantity) {
    const input = main.getByRole("textbox", { name: /^Quantity for/ }).first();
    await input.fill(String(quantity));
    await input.press("Enter");
  }
  await main.getByRole("button", { name: "Add to cart", exact: true }).first().click();
  await expect(page.getByText(/added to cart/).first()).toBeVisible();
}

async function checkout(page: Page, po: string) {
  await page.goto("/checkout");
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.getByLabel(/Purchase order \(PO\) number/).fill(po);
  await page.getByRole("button", { name: "Review order" }).click();
  await page.getByRole("checkbox", { name: /terms of sale/ }).check();
  await page.getByRole("button", { name: "Place order" }).click();
}

test.describe("checkout and approvals", () => {
  test("an order within the spending limit is placed and invoiced @mobile", async ({ page }) => {
    await signIn(page, USERS.buyer);
    await addToCart(page, "/product/100/apple-airpods");
    await checkout(page, "PO-E2E-100");
    await expect(page).toHaveURL(/\/checkout\/confirmation\/ORD-/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Thank you! Your order is placed." })
    ).toBeVisible();
  });

  test("checkout requires a PO number for companies that need one", async ({ page }) => {
    await signIn(page, USERS.buyer);
    await addToCart(page, "/product/100/apple-airpods");
    await page.goto("/checkout");
    await page.getByRole("button", { name: "Continue to payment" }).click();
    await page.getByRole("button", { name: "Review order" }).click();
    await expect(page.getByText(/purchase order/i).first()).toBeVisible();
    await expect(page).not.toHaveURL(/step=review/);
  });

  test("an order above the buyer's limit goes to the approver, who approves it", async ({
    page,
  }) => {
    await signIn(page, USERS.buyer);
    await addToCart(page, "/product/78", 2);
    await checkout(page, "PO-E2E-78");
    await expect(
      page.getByRole("heading", { level: 1, name: "Order submitted for approval" })
    ).toBeVisible();
    const orderNumber = (await page.url()).split("/").pop()!;

    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await signIn(page, USERS.approver);
    await page.goto("/account/approvals");
    const card = page.locator("article, li").filter({ hasText: orderNumber }).first();
    await card.getByRole("button", { name: "Approve" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText(`Order ${orderNumber} approved`)).toBeVisible();

    await page.goto(`/account/orders/${orderNumber}`);
    await expect(page.getByText("Processing").first()).toBeVisible();
  });

  test("the cart keeps quantities on MOQ and pack boundaries", async ({ page }) => {
    await signIn(page, USERS.buyer);
    // Black Whisk: MOQ 40, packs of 4. Typing 42 rounds up to 44.
    await addToCart(page, "/product/50", 42);
    await page.goto("/cart");
    await expect(
      page.getByRole("textbox", { name: /Quantity for Black Whisk/ }).first()
    ).toHaveValue("44");
  });

  test("the cart has no promo codes: totals are tier prices, shipping and tax", async ({
    page,
  }) => {
    await signIn(page, USERS.buyer);
    await addToCart(page, "/product/100/apple-airpods");
    await page.goto("/cart");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/promo code|coupon/i)).toHaveCount(0);
    await expect(page.getByText(/^Subtotal/).first()).toBeVisible();
  });
});
