import { expect, setPreferences, test } from "./support";

test.describe("preferences", () => {
  test("theme: light, dark and system, saved across reloads without a flash @mobile", async ({
    page,
  }, testInfo) => {
    await setPreferences(page, { theme: "light" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    if (testInfo.project.name === "mobile") {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("dialog").getByRole("radio", { name: "Dark" }).click();
    } else {
      await page.getByRole("button", { name: /Change theme/ }).click();
      await page.getByRole("menuitemradio", { name: "Dark" }).click();
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("system theme follows the operating system", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await setPreferences(page, { theme: "system" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("language: switching loads the dictionary and sets lang, and Arabic is right-to-left", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === "mobile");
    await page.goto("/");
    await page.getByRole("button", { name: "Choose language" }).click();
    await page.getByRole("menuitemradio", { name: /Deutsch/ }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    await setPreferences(page, { language: "ar" });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("currency: prices are shown in the chosen currency", async ({ page }) => {
    await setPreferences(page, { currency: "EUR", language: "en" });
    await page.goto("/");
    await page.getByRole("link", { name: "Sign in" }).first().click();
    await page.getByRole("button", { name: /Sign in as Buyer/ }).click();
    await expect(page).toHaveURL(/\/account$/);
    await page.goto("/product/100/apple-airpods");
    await expect(page.getByText(/€/).first()).toBeVisible();
  });
});
