import { expect, test } from "./support";
import { storedState } from "./content-support";

interface Consent {
  analytics: boolean;
  marketing: boolean;
  personalization: boolean;
  decidedAt: string | null;
}
interface ConsentLog {
  records: Array<{ method: string; synthetic?: boolean }>;
}

/** Decisions made on this device (the demo seed adds synthetic ones for the back office). */
const ownDecisions = async (page: Parameters<typeof storedState>[0]) =>
  ((await storedState<ConsentLog>(page, "consent-log"))?.records ?? [])
    .filter((record) => !record.synthetic)
    .map((record) => record.method);

// No acceptCookies(): these tests are about the banner itself.
test.describe("content: cookie consent", () => {
  // The first visit seeds the demo data; leave room when the whole suite runs in parallel.
  test.describe.configure({ timeout: 120_000 });

  test("asks on the first visit, above the tab bar; reject all is remembered @mobile", async ({
    page,
  }) => {
    await page.goto("/stores");
    const banner = page.getByRole("region", { name: "We value your privacy" });
    await expect(banner).toBeVisible({ timeout: 30_000 });
    await expect(banner).toBeFocused();
    await expect(banner.getByRole("link", { name: "cookie policy" })).toHaveAttribute(
      "href",
      "/policies/cookies"
    );
    // Phones: the bottom sheet sits above the tab bar instead of covering it.
    const tabBar = page.getByRole("navigation", { name: "Shop", exact: true }).last();
    if (test.info().project.name === "mobile") {
      await expect(tabBar).toBeVisible();
      const [sheet, bar] = await Promise.all([banner.boundingBox(), tabBar.boundingBox()]);
      expect(sheet!.y + sheet!.height).toBeLessThanOrEqual(bar!.y + 1);
    }

    await banner.getByRole("button", { name: "Reject all" }).click();
    await expect(banner).toBeHidden();
    await expect(page.getByText("Only strictly necessary storage will be used")).toBeVisible();
    expect(await storedState<Consent>(page, "consent")).toMatchObject({
      analytics: false,
      marketing: false,
      personalization: false,
      decidedAt: expect.any(String),
    });
    await expect.poll(() => ownDecisions(page)).toEqual(["reject_all"]);

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 30_000 });
    await expect(banner).toBeHidden();
  });

  test("customise per category; the footer's cookie settings reopen the choice", async ({
    page,
  }) => {
    await page.goto("/help");
    const banner = page.getByRole("region", { name: "We value your privacy" });
    await banner.getByRole("button", { name: "Customise" }).click();
    const dialog = page.getByRole("dialog", { name: "Cookie settings" });
    await expect(dialog).toBeVisible();
    const necessary = dialog.getByRole("switch", { name: /^Strictly necessary/ });
    await expect(necessary).toBeChecked();
    await expect(necessary).toBeDisabled();
    const analytics = dialog.getByRole("switch", { name: /^Analytics/ });
    await expect(analytics).not.toBeChecked();
    await analytics.click();
    await expect(analytics).toBeChecked();
    await expect(dialog.getByText("nbs:analytics")).toBeVisible();
    await dialog.getByRole("button", { name: "Save my choices" }).click();

    await expect(dialog).toBeHidden();
    await expect(banner).toBeHidden();
    await expect(page.getByText("Your cookie choices were saved")).toBeVisible();
    expect(await storedState<Consent>(page, "consent")).toMatchObject({
      analytics: true,
      marketing: false,
      personalization: false,
    });

    await page.getByRole("button", { name: "Cookie settings" }).click();
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Customise" }).click();
    await expect(dialog.getByRole("switch", { name: /^Analytics/ })).toBeChecked();
    await expect(dialog.getByText(/Your choices were last saved on/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    // Closing the dialog isn't a decision: the banner stays until one is made.
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Accept all" }).click();
    await expect(banner).toBeHidden();
    expect(await storedState<Consent>(page, "consent")).toMatchObject({
      analytics: true,
      marketing: true,
      personalization: true,
    });
    await expect.poll(() => ownDecisions(page)).toEqual(["custom", "accept_all"]);
  });
});
