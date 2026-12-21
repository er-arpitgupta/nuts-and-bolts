import { acceptCookies, CUSTOMERS, expect, test } from "./support";
import { READY, openShop, signInAs } from "./checkout-support";

test.describe("checkout: orders and returns", () => {
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("Emma returns AirPods from a delivered order for store credit", async ({ page }) => {
    await signInAs(page, CUSTOMERS.emma.email);
    await page.goto("/account/orders/ORD-SEED-1002");
    await expect(page.getByRole("heading", { level: 1, name: "Order ORD-SEED-1002" })).toBeVisible(
      READY
    );
    await expect(page.getByText(/Returns open until/)).toBeVisible();
    await page.getByRole("link", { name: "Start a return" }).click();

    await expect(
      page.getByRole("heading", { level: 1, name: "Return items from order ORD-SEED-1002" })
    ).toBeVisible(READY);
    const main = page.getByRole("main");
    await main.getByRole("button", { name: "Request return" }).click();
    await expect(main.getByText("Choose at least one item to return.").first()).toBeVisible();

    const quantity = main.getByRole("textbox", { name: "Quantity of Apple Airpods to return" });
    await quantity.fill("1");
    await quantity.press("Enter");
    await main.getByRole("combobox", { name: "Reason for returning Apple Airpods" }).click();
    await page.getByRole("option", { name: "Arrived damaged" }).click();
    await main.getByRole("radio", { name: /Store credit \(gift card\)/ }).check();
    await main.getByRole("radio", { name: /Courier pick-up/ }).check();
    await expect(main.getByText(/^Estimated refund: \$/)).toBeVisible();
    await main.getByRole("button", { name: "Request return" }).click();

    await expect(page.getByText(/^Return RMA-[\w-]+ requested$/).first()).toBeVisible(READY);
    await expect(page).toHaveURL(/\/account\/returns/, READY);
    const request = page.getByRole("listitem").filter({ hasText: "Arrived damaged" }).first();
    await expect(request).toContainText("Requested");
    await expect(request).toContainText("ORD-SEED-1002");
  });

  test("Emma cancels an order that hasn't shipped yet", async ({ page }) => {
    await signInAs(page, CUSTOMERS.emma.email);
    await page.goto("/account/orders/ORD-SEED-1004");
    await page.getByRole("button", { name: "Cancel order" }).click(READY);
    const dialog = page.getByRole("dialog", { name: "Cancel order ORD-SEED-1004?" });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText("Subscriptions started with this order will be cancelled too.")
    ).toBeVisible();
    await dialog.getByRole("combobox").click();
    await page.getByRole("option", { name: "I ordered by mistake" }).click();
    await dialog.getByRole("button", { name: "Cancel order" }).click();

    await expect(page.getByText("Order ORD-SEED-1004 was cancelled").first()).toBeVisible();
    await expect(page.getByText("This order was cancelled")).toBeVisible();
    await expect(page.getByText("Reason: I ordered by mistake")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cancel order" })).toHaveCount(0);
  });

  test("a guest looks up an order with its number and email", async ({ page }) => {
    await openShop(page);
    await page.goto("/order-status");
    const main = page.getByRole("main");
    await main.getByLabel("Order number").fill("ORD-SEED-1003", READY);
    await main.getByRole("textbox", { name: "Email" }).fill("someone@example.com");
    await main.getByRole("button", { name: "Find my order" }).click();
    await expect(
      main.getByText("We couldn't find an order with this number and email.", { exact: false })
    ).toBeVisible();

    await main.getByRole("textbox", { name: "Email" }).fill(CUSTOMERS.emma.email);
    await main.getByRole("button", { name: "Find my order" }).click();
    await expect(main.getByRole("heading", { name: "Order ORD-SEED-1003" })).toBeVisible();
    await expect(main.getByText("Shipped").first()).toBeVisible();
    await expect(main.getByText("1Z999AA10123456784").first()).toBeVisible();
    // Read-only: no account actions for a looked-up order.
    await expect(main.getByRole("button", { name: "Cancel order" })).toHaveCount(0);
  });

  test("the order list filters by status and search text in the URL", async ({ page }) => {
    await signInAs(page, CUSTOMERS.emma.email);
    await page.goto("/account/orders?status=delivered");
    const orders = page.getByRole("list", { name: "Your orders" });
    await expect(orders.locator(":scope > li")).toHaveCount(1, READY);
    await expect(orders).toContainText("ORD-SEED-1002");
    await page.goto("/account/orders?q=iphone");
    await expect(orders.locator(":scope > li")).toHaveCount(1, READY);
    await expect(orders).toContainText("ORD-SEED-1003");
  });
});
