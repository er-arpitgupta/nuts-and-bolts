import type { Locator, Page } from "@playwright/test";
import { acceptCookies, CUSTOMERS, expect, setPreferences, test } from "./support";
import { READY, axeViolations, continueTo, fillCart, openShop, signInAs } from "./checkout-support";

const PAGES: Array<{ path: string; signedIn?: boolean; ready: (page: Page) => Locator }> = [
  { path: "/cart", ready: (page) => page.getByRole("button", { name: "Go to checkout" }) },
  {
    path: "/checkout",
    ready: (page) => page.getByRole("button", { name: "Continue to Delivery" }),
  },
  { path: "/login", ready: (page) => page.getByRole("heading", { level: 1, name: "Sign in" }) },
  {
    path: "/account",
    signedIn: true,
    ready: (page) => page.getByRole("heading", { level: 1, name: /^Hi, Emma/ }),
  },
];

for (const theme of ["light", "dark"] as const) {
  test.describe(`checkout accessibility (${theme} theme)`, () => {
    test.describe.configure({ timeout: 240_000 });

    test.beforeEach(async ({ page }) => {
      await setPreferences(page, { theme });
      await acceptCookies(page);
    });

    test("cart, checkout, sign-in and the account overview have no serious axe violations", async ({
      page,
    }) => {
      await openShop(page);
      await fillCart(page, [{ productId: 7 }, { productId: 119, subscription: "1m" }]);
      const problems: string[] = [];
      for (const { path, signedIn, ready } of PAGES) {
        if (signedIn) await signInAs(page, CUSTOMERS.emma.email);
        await page.goto(path);
        await expect(ready(page)).toBeVisible(READY);
        problems.push(...(await axeViolations(page)).map((problem) => `${path}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });

    test("the checkout's delivery and payment steps and the cart drawer have no serious axe violations", async ({
      page,
    }) => {
      await signInAs(page, CUSTOMERS.emma.email);
      await fillCart(page, [{ productId: 7 }]);
      await page.goto("/checkout");
      await expect(page.getByRole("button", { name: "Continue to Delivery" })).toBeVisible(READY);
      await continueTo(page, "Delivery", "Delivery method");
      await page.getByRole("radio", { name: /Click & collect/ }).check();
      await page
        .getByRole("region", { name: "Collection branch" })
        .getByRole("radio")
        .first()
        .check();
      const problems = (await axeViolations(page)).map((problem) => `delivery: ${problem}`);
      await continueTo(page, "Payment", "Payment");
      problems.push(...(await axeViolations(page)).map((problem) => `payment: ${problem}`));

      await page.getByRole("button", { name: /^Cart, / }).click();
      const drawer = page.getByRole("dialog", { name: /^Your cart/ });
      await expect(drawer.getByRole("link", { name: "View cart" })).toBeVisible(READY);
      problems.push(...(await axeViolations(page)).map((problem) => `drawer: ${problem}`));
      expect(problems).toEqual([]);
    });
  });
}
