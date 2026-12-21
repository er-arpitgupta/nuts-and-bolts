import { acceptCookies, CUSTOMERS, expect, test } from "./support";
import { READY, signInAs } from "./discovery-support";

test.describe("discovery: account pages", () => {
  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
    await signInAs(page, CUSTOMERS.emma.email);
  });

  test("stock and price alerts are checked against the catalogue and can be removed", async ({
    page,
  }) => {
    await page.goto("/account/alerts");
    await expect(page.getByRole("heading", { level: 1, name: "Stock & price alerts" })).toBeVisible(
      READY
    );
    const alerts = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("button", { name: /^Remove the alert for / }) });
    await expect(alerts).toHaveCount(3, READY);
    // The shirt is back in her size and the phone got cheaper: both alerts have fired.
    await expect(alerts.filter({ hasText: "Triggered" })).toHaveCount(2, READY);
    await expect(page.getByText("1 alert waiting")).toBeVisible();
    await expect(alerts.filter({ hasText: "Apple AirPods" })).toContainText("Still sold out");

    await page.getByRole("button", { name: "Remove the alert for Apple AirPods" }).click();
    await expect(alerts).toHaveCount(2);
    await expect(page.getByText("1 alert waiting")).toBeHidden();
  });

  test("my reviews lists their status and a review can be deleted @mobile", async ({ page }) => {
    await page.goto("/account/reviews");
    await expect(page.getByRole("heading", { level: 1, name: "My reviews" })).toBeVisible(READY);
    const reviews = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("button", { name: /^Delete your review of / }) });
    await expect(reviews).toHaveCount(2, READY);
    await expect(reviews.first()).toContainText("Published");

    await page.getByRole("button", { name: "Delete your review of Apple AirPods" }).click();
    const confirm = page.getByRole("dialog", { name: "Delete this review?" });
    await confirm.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(reviews).toHaveCount(1);
    // She bought them, so they are offered for a new review.
    await expect(page.getByRole("link", { name: "Write a review of Apple AirPods" })).toBeVisible();
  });
});
