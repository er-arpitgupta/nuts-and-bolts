import { acceptCookies, CATALOG, CUSTOMERS, expect, test } from "./support";
import { readClipboard, shareByCopying, signIn, storedState } from "./content-support";

const titleOf = (id: number) => CATALOG.products.find((product) => product.id === id)!.title;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

interface Cart {
  lines: Array<{ productId: number; quantity: number }>;
  codes: string[];
}

test.describe("content: affiliate and referral links", () => {
  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("an affiliate link explains the offer and Shop now applies the code @mobile", async ({
    page,
  }) => {
    await page.goto("/r/EMMA15");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Emma's Picks");
    await expect(page.getByText("EMMA15", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Shop now" }).click();

    await expect(page.getByText("EMMA15 is in your cart")).toBeVisible();
    await expect(page).not.toHaveURL(/\/r\//);
    expect((await storedState<Cart>(page, "cart"))?.codes).toContain("EMMA15");
    expect(await storedState(page, "attribution")).toMatchObject({
      current: { kind: "affiliate", code: "EMMA15", partner: "Emma's Picks" },
    });
    const analytics = await storedState<{ events: Array<{ name: string }> }>(page, "analytics");
    expect(analytics?.events.map((event) => event.name)).toContain("select_promotion");
  });

  test("a friend's referral link invites to register with the code", async ({ page }) => {
    await page.goto("/r/EMMA-7F3K");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("invited you");
    await expect(page.getByRole("link", { name: "Create your account" })).toHaveAttribute(
      "href",
      "/register?ref=EMMA-7F3K"
    );
  });

  test("an unknown code is explained, with a way to today's deals", async ({ page }) => {
    await page.goto("/r/NOPE-123");
    await expect(
      page.getByRole("heading", { level: 1, name: "This link isn't valid" })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "See today's deals" })).toHaveAttribute(
      "href",
      "/deals"
    );
  });
});

test.describe("content: gift registry", () => {
  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("guests find a registry and buy a gift that is still needed @mobile", async ({ page }) => {
    await page.goto("/registry");
    await page.getByRole("searchbox", { name: "Search registries" }).fill("emma");
    // The search commits to the URL after a short pause; wait for it before opening a result.
    await expect(page).toHaveURL(/q=emma/);
    await page.getByRole("link", { name: "Emma & James's wedding" }).click();

    await expect(
      page.getByRole("heading", { level: 1, name: "Emma & James's wedding" })
    ).toBeVisible();
    await expect(page.getByText("5 of 11 bought").first()).toBeVisible();
    const sofa = titleOf(12);
    await page.getByRole("button", { name: `Buy ${sofa} as a gift` }).click();
    await expect(page.getByText("Added to your cart").first()).toBeVisible();
    await expect(page.getByText("6 of 11 bought").first()).toBeVisible();
    await expect(page.getByRole("button", { name: `Buy ${sofa} as a gift` })).toHaveCount(0);
    expect((await storedState<Cart>(page, "cart"))?.lines).toEqual(
      expect.arrayContaining([expect.objectContaining({ productId: 12, quantity: 1 })])
    );
  });

  test("customers create a registry, add gifts and share it", async ({ page, context }) => {
    await shareByCopying(page, context);
    await signIn(page, CUSTOMERS.emma.email);
    await page.goto("/account/registry");
    await expect(page.getByRole("heading", { level: 1, name: "My registries" })).toBeVisible();

    await page.getByRole("button", { name: "Create registry" }).first().click();
    const form = page.getByRole("dialog", { name: "Create a registry" });
    await form.getByRole("textbox", { name: "Registry name" }).fill("Emma's housewarming");
    await form.getByRole("textbox", { name: "Hosts" }).fill("Emma Wilson");
    await form.getByRole("combobox", { name: "Occasion" }).click();
    await page.getByRole("option", { name: "Housewarming" }).click();
    const inSixMonths = new Date(Date.now() + 182 * 86_400_000).toISOString().slice(0, 10);
    await form.getByLabel("Event date").fill(inSixMonths);
    await form.getByRole("button", { name: "Save registry" }).click();
    await expect(form).toBeHidden();
    await expect(page.getByText("Registry created")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Emma's housewarming" })).toBeVisible();

    await page.getByRole("button", { name: "Add gifts" }).first().click();
    const picker = page.getByRole("dialog", { name: "Add gifts to Emma's housewarming" });
    const lamp = titleOf(47);
    await picker.getByRole("searchbox").fill("table lamp");
    await picker.getByRole("checkbox", { name: new RegExp(escape(lamp)) }).check();
    await picker.getByRole("button", { name: "Add gifts" }).click();
    await expect(picker).toBeHidden();
    await expect(page.getByText("1 gift added")).toBeVisible();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("textbox", { name: `Quantity wanted of ${lamp}` })).toHaveValue(
      "2"
    );

    await page.getByRole("button", { name: "Share registry" }).click();
    await expect(page.getByText("Registry link copied")).toBeVisible();
    const link = await readClipboard(page);
    expect(link).toMatch(/\/registry\/[\w-]+$/);

    await page.goto(new URL(link).pathname);
    await expect(
      page.getByRole("heading", { level: 1, name: "Emma's housewarming" })
    ).toBeVisible();
    await expect(page.getByText("This is your registry. Guests see it like this.")).toBeVisible();
    await page.getByRole("button", { name: `Buy ${lamp} as a gift` }).click();
    await expect(page.getByText("1 of 2 bought").first()).toBeVisible();
  });
});
