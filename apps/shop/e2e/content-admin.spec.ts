import { acceptCookies, CUSTOMERS, expect, test } from "./support";
import { signIn, storedState } from "./content-support";

interface Notifications {
  notifications: Array<{ userId: string; type: string; params: Record<string, unknown> }>;
}

const notificationTypes = async (page: Parameters<typeof storedState>[0]) =>
  ((await storedState<Notifications>(page, "notifications"))?.notifications ?? []).map(
    (notification) => notification.type
  );

test.describe("content: back office", () => {
  // Each test signs in and walks through several lazily loaded back-office pages.
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
    await signIn(page, CUSTOMERS.operator.email);
  });

  test("customers can't open the back office", async ({ page }) => {
    await signIn(page, CUSTOMERS.emma.email);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole("navigation", { name: "Back office" })).toHaveCount(0);
  });

  test("the dashboard shows key figures, sales and what needs attention", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Back office" });
    for (const label of ["Orders", "Returns", "Reviews & Q&A", "Promotions", "Analytics"])
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    await expect(page.getByText("Average order value")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Revenue per day" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Needs your attention" })).toBeVisible();
    await page.getByRole("radio", { name: "Last 14 days" }).click();
    await expect(page).toHaveURL(/days=14/);
  });

  test("an order is found, shipped with tracking and the customer is notified", async ({
    page,
  }) => {
    await page.goto("/admin/orders");
    await page.getByRole("searchbox", { name: "Search orders" }).fill("ORD-SEED-1004");
    await expect(page.getByText("1 order", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "ORD-SEED-1004" }).click();

    await expect(
      page.getByRole("heading", { level: 1, name: "Order ORD-SEED-1004" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Mark as Shipped", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Ship order ORD-SEED-1004" });
    await dialog.getByRole("button", { name: "Mark as shipped", exact: true }).click();
    await expect(dialog.getByText("This field is required.")).toHaveCount(2);
    await dialog.getByRole("combobox", { name: "Carrier" }).click();
    await page.getByRole("option", { name: "UPS" }).click();
    await dialog.getByRole("textbox", { name: "Tracking number" }).fill("1z999aa10123456785");
    await expect(dialog.getByRole("checkbox", { name: /Notify the customer/ })).toBeChecked();
    await dialog.getByRole("button", { name: "Mark as shipped", exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Order ORD-SEED-1004 marked as shipped")).toBeVisible();
    await expect(page.getByRole("link", { name: /UPS 1Z999AA10123456785/ })).toHaveAttribute(
      "href",
      /ups\.com/
    );
    await expect(page.getByRole("button", { name: "Mark as Out for delivery" })).toBeVisible();

    // Emma gets the news in her notifications.
    await signIn(page, CUSTOMERS.emma.email);
    await page.goto("/help");
    await page.getByRole("button", { name: /^Notifications/ }).click();
    await expect(page.getByText("Order ORD-SEED-1004 is on its way")).toBeVisible();
  });

  test("a return is approved and refunded, and the customer is told each time", async ({
    page,
  }) => {
    await page.goto("/admin/returns");
    const card = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { name: "RMA-SEED-2002" }) });
    await card.getByRole("button", { name: "Approve" }).click();
    const approve = page.getByRole("dialog", { name: "Approve return RMA-SEED-2002?" });
    await approve.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("Return RMA-SEED-2002 approved")).toBeVisible();
    await expect(card).toBeHidden();

    await page.getByRole("tab", { name: /^In progress/ }).click();
    await card.getByRole("button", { name: "Refund" }).click();
    const refund = page.getByRole("dialog", { name: "Refund return RMA-SEED-2002" });
    await expect(refund.getByRole("textbox", { name: "Refund amount (USD)" })).toHaveValue(
      /^\d+(\.\d+)?$/
    );
    await refund.getByRole("button", { name: "Refund" }).click();
    await expect(page.getByText(/^Refunded \$[\d.,]+ for RMA-SEED-2002$/)).toBeVisible();
    await page.getByRole("tab", { name: /^Closed/ }).click();
    await expect(card.getByText("Refunded", { exact: true })).toBeVisible();
    expect(await notificationTypes(page)).toEqual(
      expect.arrayContaining(["return_approved", "refund_issued"])
    );
  });

  test("a pending review is published with a store reply", async ({ page }) => {
    await page.goto("/admin/reviews");
    const card = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { name: "Nice colours, mirror is small" }) });
    await card
      .getByRole("textbox", { name: "Reply as the store (optional)" })
      .fill("Thanks Liam! The new edition has a bigger mirror.");
    await card.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Review published")).toBeVisible();
    await expect(card).toBeHidden();

    await page.getByRole("radio", { name: /^Published/ }).click();
    await expect(card).toBeVisible();
    await expect(card).toContainText("The new edition has a bigger mirror.");
    expect(await notificationTypes(page)).toContain("review_published");
  });

  test("a promotion is created with a unique code", async ({ page }) => {
    await page.goto("/admin/promotions");
    await page.getByRole("button", { name: "New promotion" }).click();
    const dialog = page.getByRole("dialog", { name: "New promotion" });
    await dialog.getByRole("textbox", { name: "Name", exact: true }).fill("Spring sale");
    await dialog.getByRole("textbox", { name: "Code", exact: true }).fill("emma15");
    await dialog.getByRole("spinbutton", { name: "Percent off" }).fill("20");
    await dialog.getByRole("button", { name: "Save promotion" }).click();
    await expect(dialog.getByText("Another promotion already uses this code.")).toBeVisible();

    await dialog.getByRole("textbox", { name: "Code", exact: true }).fill("spring20");
    await dialog.getByRole("button", { name: "Save promotion" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Promotion created")).toBeVisible();
    const row = page.getByRole("row").filter({ hasText: "SPRING20" });
    await expect(row).toContainText("Spring sale");
    await expect(row).toContainText("20% off");
    await expect(row).toContainText("Live");
  });
});
