import { acceptCookies, CATALOG, expect, test } from "./support";
import { readClipboard, readJsonLd, shareByCopying, storedState } from "./content-support";

const titleOf = (id: number) => CATALOG.products.find((product) => product.id === id)!.title;

test.describe("content: journal, lookbook, policies and newsletter", () => {
  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("the journal filters by category and a story links to its products @mobile", async ({
    page,
  }) => {
    await page.goto("/blog");
    await expect(
      page.getByRole("heading", { level: 1, name: "Stories, guides and gift ideas" })
    ).toBeVisible();
    await expect(page.getByText("6 stories")).toBeVisible();
    const filters = page.getByRole("group", { name: "Filter stories by category" });
    await filters.getByRole("button", { name: "Tech" }).click();
    await expect(filters.getByRole("button", { name: "Tech" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(page).toHaveURL(/category=tech/);
    await expect(page.getByText("1 story")).toBeVisible();
    await page.getByRole("link", { name: "Wireless earbuds: a no-nonsense buying guide" }).click();

    await expect(
      page.getByRole("heading", { level: 1, name: "Wireless earbuds: a no-nonsense buying guide" })
    ).toBeVisible();
    await expect.poll(async () => (await readJsonLd(page))?.["@type"]).toBe("Article");
    const shop = page.getByRole("region", { name: "Shop the story" });
    await expect(shop.getByRole("link", { name: titleOf(100), exact: true })).toHaveAttribute(
      "href",
      /^\/product\/100\//
    );
    await expect(shop.locator("article")).toHaveCount(5);
    await expect(page.getByRole("heading", { name: "Keep reading" })).toBeVisible();

    await page.getByRole("link", { name: "#Buying guide" }).click();
    await expect(page).toHaveURL(/\/blog\?tag=buying-guide/);
    await expect(page.getByText("Tagged: Buying guide")).toBeVisible();
    await expect(page.getByText("2 stories")).toBeVisible();
  });

  test("a story's link can be copied for sharing", async ({ page, context }) => {
    await shareByCopying(page, context);
    await page.goto("/blog/gifts-under-50");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Thoughtful gifts under");
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByText("Link copied to your clipboard")).toBeVisible();
    expect(await readClipboard(page)).toMatch(/\/blog\/gifts-under-50$/);
  });

  test("the lookbook shows each look with its pieces, ready to add to the cart", async ({
    page,
  }) => {
    await page.goto("/lookbook");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const look of ["City weekend", "Smart casual", "Summer escape", "Evening glam"])
      await expect(page.getByRole("heading", { level: 2, name: look })).toBeVisible();
    await expect(page.getByText(/^Complete look: /).first()).toBeVisible();
    await expect(page.getByRole("link", { name: titleOf(177), exact: true })).toHaveAttribute(
      "href",
      /^\/product\/177\//
    );
    await page
      .getByRole("button", { name: /^Add to cart: .+$/ })
      .first()
      .click();
    await expect(page.getByText("Added to your cart")).toBeVisible();
  });

  test("a policy has a table of contents, a print button and a not-found page", async ({
    page,
  }) => {
    await page.goto("/policies/returns");
    await expect(
      page.getByRole("heading", { level: 1, name: "Returns & refunds policy" })
    ).toBeVisible();
    await expect(page.getByText(/^Last updated /)).toBeVisible();
    const toc = page.getByRole("navigation", { name: "On this page" });
    await toc.getByRole("link", { name: "Refunds", exact: true }).click();
    await expect(page).toHaveURL(/#returns-refunds$/);
    await expect(
      page.getByRole("heading", { level: 2, name: /^\d+\.\s*Refunds$/ })
    ).toBeInViewport();

    await page.evaluate(() => {
      window.print = () => document.body.setAttribute("data-printed", "true");
    });
    await page.getByRole("button", { name: "Print this policy" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-printed", "true");

    await page.goto("/policies/refund-anything");
    await expect(page.getByRole("heading", { level: 1, name: "Policy not found" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Cookie policy" }).first()).toHaveAttribute(
      "href",
      "/policies/cookies"
    );
  });

  test("newsletter sign-up asks for consent and a confirmed address, then gives the code", async ({
    page,
  }) => {
    await page.goto("/help");
    const form = page.getByRole("form", { name: "Get 10% off your first order" });
    await form.getByRole("textbox", { name: "Email address" }).fill("noah@example.com");
    await form.getByRole("button", { name: "Subscribe" }).click();
    await expect(
      form.getByText("Please tick the box to agree to receive our e-mails.")
    ).toBeVisible();
    await expect(form.getByRole("checkbox")).toBeFocused();
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: "Subscribe" }).click();

    await expect(page.getByText("Check your inbox")).toBeVisible();
    await page.getByRole("button", { name: "Open the confirmation e-mail (demo)" }).click();
    await expect(page.getByText("You're subscribed!")).toBeVisible();
    await expect(page.getByText("WELCOME10", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Add to my cart" }).click();
    await expect(page.getByText("WELCOME10 will be applied to your cart")).toBeVisible();
    expect((await storedState<{ codes: string[] }>(page, "cart"))?.codes).toContain("WELCOME10");
    const analytics = await storedState<{ events: Array<{ name: string }> }>(page, "analytics");
    expect(analytics?.events.map((event) => event.name)).toContain("generate_lead");

    // Remembered on this device.
    await page.reload();
    await expect(page.getByText("Subscribed as noah@example.com")).toBeVisible();
  });
});
