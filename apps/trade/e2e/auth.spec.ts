import type { Page } from "@playwright/test";
import { APPLICATIONS, expect, signIn, test, USERS } from "./support";

async function choose(page: Page, field: string, option: string | RegExp) {
  await page.getByRole("combobox", { name: new RegExp(field) }).click();
  await page.getByRole("option", { name: option }).click();
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function trySignIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Work email" }).fill(email);
  await page.getByRole("textbox", { name: "Password", exact: true }).fill("whatever123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test.describe("authentication and access", () => {
  test("private pages redirect to sign-in and come back afterwards @mobile", async ({ page }) => {
    await page.goto("/account/orders");
    await expect(page).toHaveURL(/\/login\?redirect=%2Faccount%2Forders/);
    await page.getByRole("textbox", { name: "Work email" }).fill(USERS.buyer.email);
    await page.getByRole("textbox", { name: "Password", exact: true }).fill(USERS.buyer.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/account\/orders$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("wrong credentials show an error and keep the user on the page", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("textbox", { name: "Work email" }).fill(USERS.buyer.email);
    await page.getByRole("textbox", { name: "Password", exact: true }).fill("wrong-password1");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("The email or password is incorrect.")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("redirects after sign-in never leave the site", async ({ page }) => {
    await signIn(page, USERS.buyer, { from: "/login?redirect=//evil.example" });
    await expect(page).toHaveURL(/localhost:\d+\/account$/);
  });

  test("demo account buttons sign in with one click and sign-out returns home", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Sign in as Approver/ }).click();
    await expect(page).toHaveURL(/\/account$/);
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
  });

  test("buyers cannot open administration pages", async ({ page }) => {
    await signIn(page, USERS.buyer);
    await page.goto("/admin/users");
    await expect(
      page.getByRole("heading", { level: 1, name: "You don't have access" })
    ).toBeVisible();
    await page.goto("/admin/applications");
    await expect(
      page.getByRole("heading", { level: 1, name: "You don't have access" })
    ).toBeVisible();
  });
});

test.describe("trade account applications", () => {
  test("businesses apply, get a reference and follow the review", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Apply for a trade account" }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Apply for a trade account" })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Google/ })).toHaveCount(0);

    // An incomplete form lists its errors and puts the focus on the first one.
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByRole("textbox", { name: /Legal company name/ })).toBeFocused();

    await page
      .getByRole("textbox", { name: /Legal company name/ })
      .fill("Bayside Bistro Group LLC");
    await page.getByRole("textbox", { name: /Tax \/ VAT ID/ }).fill("12-3456789");
    await choose(page, "Industry", "Restaurants & food service");
    await choose(page, "Number of employees", "10–49");
    await choose(page, "Expected monthly spend", "$5,000–$25,000");
    await page.getByRole("textbox", { name: /Full name/ }).fill("Dana Whitfield");
    await page.getByRole("textbox", { name: /Job title/ }).fill("Operations manager");
    await page.getByRole("textbox", { name: /Work email/ }).fill("dana@baysidebistro.example");
    await page.getByRole("textbox", { name: /^Phone/ }).fill("+1 415 555 0142");
    await page.getByRole("textbox", { name: /Street address/ }).fill("500 Embarcadero");
    await page.getByRole("textbox", { name: /^City/ }).fill("San Francisco");
    await page.getByRole("textbox", { name: /Postal code/ }).fill("94111");
    await page.getByRole("radio", { name: /Net 60/ }).check();
    await page.getByRole("checkbox", { name: /terms of trade/ }).check();
    await page.getByRole("button", { name: "Submit application" }).click();

    await expect(
      page.getByRole("heading", { level: 1, name: "Application received" })
    ).toBeVisible();
    const reference = (await page.getByText(/^APP-\d{6}-\d{4}$/).textContent())!;
    await page.getByRole("link", { name: "Check application status" }).click();
    await expect(page).toHaveURL(/\/register\/status$/);
    await expect(page.getByRole("heading", { name: `Application ${reference}` })).toBeVisible();
    await expect(page.getByText("Under review").first()).toBeVisible();

    // Until it is approved, signing in explains why instead of "wrong password".
    await trySignIn(page, "dana@baysidebistro.example");
    await expect(
      page.getByText(/application for this email is still being reviewed/)
    ).toBeVisible();
  });

  test("declined applicants are told why when they sign in and on the status page", async ({
    page,
  }) => {
    await trySignIn(page, APPLICATIONS.rejected.email);
    await expect(page.getByText(/application for this email wasn't approved/)).toBeVisible();
    await page.getByRole("link", { name: "Check application status" }).first().click();
    await expect(page).toHaveURL(/\/register\/status$/);
    await page.getByRole("textbox", { name: /Work email/ }).fill(APPLICATIONS.rejected.email);
    await page
      .getByRole("textbox", { name: /Application reference/ })
      .fill(APPLICATIONS.rejected.reference.toLowerCase());
    await page.getByRole("button", { name: "Check status" }).click();
    await expect(page.getByText("Not approved").first()).toBeVisible();
    await expect(page.getByText(/couldn't verify the EIN/)).toBeVisible();
  });

  test("the store operator opens the account and the new administrator signs in", async ({
    page,
  }) => {
    const { company, contact, email, id } = APPLICATIONS.pending;
    await signIn(page, USERS.operator);
    await expect(page.getByRole("link", { name: /^Applications/ }).first()).toBeVisible();
    await page.goto("/admin/applications");
    await expect(
      page.getByRole("heading", { level: 1, name: "Trade account applications" })
    ).toBeVisible();
    await page.getByRole("link", { name: `Review the application from ${company}` }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/applications/${id}$`));

    await page.getByRole("button", { name: "Approve", exact: true }).click();
    const approve = page.getByRole("dialog", { name: `Open a trade account for ${company}` });
    // Suggested from the expected monthly spend ($25,000–$100,000).
    await expect(approve.getByRole("spinbutton", { name: /Credit limit/ })).toHaveValue("150000");
    await approve.getByRole("button", { name: "Approve and open account" }).click();

    const created = page.getByRole("dialog", { name: "User added" });
    await expect(created).toContainText(email);
    const password = (await created.locator("code").textContent())!.trim();
    await created.getByRole("button", { name: "Done" }).click();
    await expect(page.getByText("Account opened", { exact: true })).toBeVisible();

    await signOut(page);
    await signIn(page, { email, password });
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByText(company).first()).toBeVisible();
    await page.getByRole("button", { name: "Account menu" }).click();
    await expect(page.getByRole("menu").getByText(contact)).toBeVisible();
  });
});
