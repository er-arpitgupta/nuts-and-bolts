import { acceptCookies, CUSTOMERS, expect, test } from "./support";
import { READY, openShop } from "./checkout-support";

test.describe("checkout: sign-in and registration", () => {
  test.describe.configure({ timeout: 120_000 });

  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
    await openShop(page);
  });

  test("a new customer registers, gets the welcome bonus and a welcome notification", async ({
    page,
  }) => {
    await page.goto("/register?ref=EMMA-TEST");
    await expect(page.getByRole("heading", { level: 1, name: "Create your account" })).toBeVisible(
      READY
    );
    const main = page.getByRole("main");
    // The referral code from the link is prefilled.
    const referral = main.getByRole("textbox", { name: "Referral code" });
    await expect(referral).toHaveValue("EMMA-TEST");
    await referral.fill("");
    await main.getByRole("textbox", { name: "Full name" }).fill("Mia Rossi");
    await main.getByRole("textbox", { name: "Email" }).fill("mia.rossi@example.com");
    const password = main.getByRole("textbox", { name: "Password" });
    await password.fill("short");
    await main.getByRole("button", { name: "Create account" }).click();
    await expect(password).toHaveAttribute("aria-invalid", "true");

    await password.fill("Sunshine42");
    await main.getByRole("checkbox", { name: /Email me offers/ }).check();
    await main.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByText("Welcome to Nuts & Bolts Shop, Mia!")).toBeVisible(READY);
    await expect(page.getByRole("heading", { level: 1, name: "Hi, Mia" })).toBeVisible(READY);
    await expect(page.getByText("200 points").first()).toBeVisible();

    await page.goto("/account/notifications");
    await expect(page.getByText("Welcome to Nuts & Bolts Shop").first()).toBeVisible(READY);
  });

  test("a customer signs in with a one-time code from the email", async ({ page }) => {
    await page.goto("/login?redirect=%2Faccount%2Forders");
    const main = page.getByRole("main");
    await main.getByRole("radio", { name: "Email me a code" }).click();
    await main.getByRole("textbox", { name: "Email" }).fill(CUSTOMERS.liam.email);
    await main.getByRole("button", { name: "Email me a code" }).click();

    // The demo store shows the code in a toast instead of sending an email.
    const toast = page.getByText(/^Demo: your code is \d{6}$/);
    await expect(toast).toBeVisible(READY);
    const code = /\d{6}/.exec((await toast.textContent()) ?? "")?.[0] ?? "";
    await expect(main.getByRole("button", { name: /New code in \d+ s/ })).toBeDisabled();

    const input = main.getByRole("textbox", { name: "6-digit code" });
    await input.fill(code === "000000" ? "111111" : "000000");
    await main.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      main.getByText("That code isn't right. Check the email we sent and try again.")
    ).toBeVisible();
    await input.fill(code);
    await main.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page).toHaveURL(/\/account\/orders/, READY);
    await expect(page.getByText("Welcome back, Liam!")).toBeVisible();
  });

  test("password sign-in pauses after five wrong passwords", async ({ page }) => {
    await page.goto("/login");
    const main = page.getByRole("main");
    await main.getByRole("textbox", { name: "Email" }).fill(CUSTOMERS.emma.email);
    const password = main.getByRole("textbox", { name: "Password" });
    const submit = main.getByRole("button", { name: "Sign in", exact: true });
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await password.fill(`Wrong${attempt}pass`);
      await submit.click();
      await expect(main.getByText(/That email and password don't match/)).toBeVisible();
      await expect(submit).toBeEnabled();
    }
    await password.fill("Wrong4pass");
    await submit.click();
    await expect(main.getByText(/Too many attempts/)).toBeVisible();
    await expect(main.getByRole("button", { name: /Try again in \d+ s/ })).toBeDisabled();
  });

  test("the demo accounts card signs in with one click and honours the redirect", async ({
    page,
  }) => {
    await page.goto("/login?redirect=%2Faccount%2Floyalty");
    await page
      .getByRole("button", { name: `Sign in as ${CUSTOMERS.emma.name} (${CUSTOMERS.emma.email})` })
      .click();
    await expect(page).toHaveURL(/\/account\/loyalty/, READY);
    await expect(page.getByText("Welcome back, Emma!")).toBeVisible();
  });
});
