import { acceptCookies, CUSTOMERS, expect, test } from "./support";
import { readJsonLd, signIn, storedState } from "./content-support";

test.describe("content: help, contact, stores and chat", () => {
  test.beforeEach(async ({ page }) => acceptCookies(page));

  test("help search finds answers and opens them in their topic @mobile", async ({ page }) => {
    await page.goto("/help");
    await expect(page.getByRole("heading", { level: 1, name: "How can we help?" })).toBeVisible();
    await page.getByRole("searchbox", { name: "Search the help center" }).fill("refund");
    const results = page.getByRole("region", { name: /answers? for “refund”/ });
    await expect(results).toBeVisible();
    await expect(results.getByText("When will I get my refund?")).toBeVisible();
    await results.getByRole("link", { name: "Open in Returns & refunds" }).first().click();

    await expect(page).toHaveURL(/\/help\?topic=returns#returns-/);
    await expect(page.getByRole("heading", { level: 2, name: "Returns & refunds" })).toBeVisible();
  });

  test("a deep link opens the question, with links to the right pages", async ({ page }) => {
    await page.goto("/help?topic=returns#returns-start");
    const question = page.locator("details", { hasText: "How do I start a return?" });
    await expect(question).toHaveAttribute("open", "");
    await expect(question.getByRole("link", { name: "Returns", exact: true })).toHaveAttribute(
      "href",
      "/account/returns"
    );
    await expect(question.getByRole("link", { name: "stores", exact: true })).toHaveAttribute(
      "href",
      "/stores"
    );
    // Other questions of the topic stay closed.
    await expect(
      page.locator("details", { hasText: "When will I get my refund?" })
    ).not.toHaveAttribute("open", "");
    // FAQPage structured data for the topic.
    await expect.poll(async () => (await readJsonLd(page))?.["@type"]).toBe("FAQPage");
  });

  test("the contact form validates and sends a message", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByRole("heading", { level: 1, name: "Contact us" })).toBeVisible();
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("textbox", { name: "Your name", exact: true })).toBeFocused();

    await page.getByRole("textbox", { name: "Your name", exact: true }).fill("Noah Brown");
    await page.getByRole("textbox", { name: "Email", exact: true }).fill("noah@example.com");
    await page.getByRole("combobox", { name: "Topic" }).click();
    await page.getByRole("option", { name: "Returns, exchanges and refunds" }).click();
    await page
      .getByRole("textbox", { name: "Message", exact: true })
      .fill("The jacket I ordered is too small. Can I exchange it for a size up?");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("heading", { name: /Your message is on its way/ })).toBeVisible();
    await expect(page.getByText("Reference number", { exact: true })).toBeVisible();
  });

  test("signed-in customers find their details filled in", async ({ page }) => {
    await signIn(page, CUSTOMERS.emma.email);
    await page.goto("/contact");
    await expect(page.getByRole("textbox", { name: "Your name", exact: true })).toHaveValue(
      CUSTOMERS.emma.name
    );
    await expect(page.getByRole("textbox", { name: "Email", exact: true })).toHaveValue(
      CUSTOMERS.emma.email
    );
  });

  test("store search and 'my store', which is then listed first @mobile", async ({ page }) => {
    await page.goto("/stores");
    await expect(
      page.getByRole("heading", { level: 1, name: "Visit us, or collect for free" })
    ).toBeVisible();
    const stores = page.getByRole("region", { name: "Our stores" });
    const names = stores.getByRole("heading", { level: 3 });
    await expect(names).toHaveCount(8);
    await expect
      .poll(async () =>
        ((await readJsonLd(page))?.["@graph"] as Array<{ "@type": string }>).map(
          (node) => node["@type"]
        )
      )
      .toEqual(Array(8).fill("Store"));

    await page.getByRole("searchbox", { name: "Search stores" }).fill("calgary");
    await expect(page).toHaveURL(/q=calgary/);
    await expect(names).toHaveText(["Calgary"]);
    await expect(stores.getByRole("link", { name: /Get directions/ })).toHaveAttribute(
      "href",
      /google\.com\/maps/
    );
    await stores.getByRole("button", { name: "Set Calgary as my store" }).click();
    await expect(page.getByText("Calgary is now your store")).toBeVisible();

    await page.goto("/stores");
    await expect(names.first()).toHaveText("Calgary");
    await expect(stores.getByRole("button", { name: "Remove Calgary as my store" })).toBeVisible();
    expect(await storedState(page, "store-preference")).toMatchObject({ storeId: "210100" });
  });

  test("the chat assistant tracks an order by number and e-mail @mobile", async ({ page }) => {
    await page.goto("/help");
    await page.getByRole("button", { name: "Chat with us" }).click();
    const panel = page.getByRole("dialog", { name: "Bolt, the shop assistant" });
    await expect(panel).toBeVisible();
    const log = panel.getByRole("log", { name: "Conversation with Bolt" });
    await expect(log).toContainText("I'm Bolt");

    await panel
      .getByRole("group", { name: "Suggested questions" })
      .getByRole("button", { name: "Track my order" })
      .click();
    await expect(log).toContainText("What's your order number?");
    const input = panel.getByRole("textbox", { name: "Your message" });
    await expect(input).toBeFocused();
    await input.fill("ORD-SEED-1003");
    await panel.getByRole("button", { name: "Send" }).click();
    await expect(log).toContainText("Which e-mail address did you use for order ORD-SEED-1003?");
    await input.fill(CUSTOMERS.emma.email);
    await panel.getByRole("button", { name: "Send" }).click();
    await expect(log).toContainText("Good news: order ORD-SEED-1003 has shipped!");
    await expect(log.getByRole("link", { name: "View order details" })).toHaveAttribute(
      "href",
      "/order-status"
    );

    // The conversation is kept on this device; Escape closes the panel.
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await page.reload();
    await page.getByRole("button", { name: /^Chat with us/ }).click();
    await expect(log).toContainText("has shipped");
    await panel.getByRole("button", { name: "Clear conversation" }).click();
    await expect(log).not.toContainText("has shipped");
  });

  test("the chat answers from the help centre and hands over to a person", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Chat with us" }).click();
    const panel = page.getByRole("dialog", { name: "Bolt, the shop assistant" });
    const log = panel.getByRole("log", { name: "Conversation with Bolt" });
    await panel.getByRole("textbox", { name: "Your message" }).fill("how long do gift cards last");
    await panel.getByRole("button", { name: "Send" }).click();
    await expect(log).toContainText("Here's what I found in our help centre:");
    await expect(
      log.getByRole("link", { name: "More answers in the help centre" }).first()
    ).toBeVisible();

    await panel.getByRole("button", { name: "Talk to a person" }).click();
    await expect(log).toContainText("You're number");
    await expect(log.getByRole("link", { name: "Open the contact form" })).toHaveAttribute(
      "href",
      "/contact"
    );
  });
});
