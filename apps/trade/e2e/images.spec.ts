import { expect, setPreferences, test, TRADE_PRODUCTS } from "./support";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);
const firstProduct = TRADE_PRODUCTS[0]!;
const galleryProduct = TRADE_PRODUCTS.find((product) => product.images.length > 2)!;

test.describe("product images", () => {
  test("the product page shows the card thumbnail while the full image downloads", async ({
    page,
  }) => {
    let releaseFullImage = () => {};
    const fullImageRequested = new Promise<void>((resolve) => {
      void page.route(/cdn\.dummyjson\.com\/product-images\/.*\/1\.webp/, async (route) => {
        resolve();
        await new Promise<void>((release) => (releaseFullImage = release));
        await route.fulfill({ body: PIXEL, contentType: "image/png" });
      });
    });

    await page.goto(`/product/${galleryProduct.id}`);
    await fullImageRequested;
    const gallery = page
      .locator("div.group")
      .filter({ has: page.getByRole("img", { name: galleryProduct.title }) });
    await expect(gallery.locator('img[aria-hidden="true"][src$="thumbnail.webp"]')).toHaveCount(1);
    // The thumbnail strip waits until the main image has loaded.
    await expect(page.getByRole("button", { name: /Show image 2/ }).locator("img")).toHaveCount(0);

    releaseFullImage();
    await expect(gallery.locator('img[aria-hidden="true"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Show image 2/ }).locator("img")).toHaveCount(1);
  });

  test("the catalogue requests only the thumbnails of the cards it renders, from the mirror", async ({
    page,
  }) => {
    const cdnImages: string[] = [];
    const mirrored: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (/cdn\.dummyjson\.com\/product-images\//.test(url)) cdnImages.push(url);
      if (url.includes("/img/product-images/")) mirrored.push(url);
    });
    await setPreferences(page, { pageSize: 12 });
    await page.goto("/products");
    await expect(page.locator("article")).toHaveCount(12);
    await expect.poll(() => mirrored.length).toBeGreaterThan(0);
    // Scanning the cards with the mouse must not fetch product-page images.
    for (const card of await page.locator("article").all()) await card.hover();
    await page.waitForTimeout(1000);
    expect(cdnImages).toEqual([]);
    expect(mirrored.every((url) => url.endsWith("/thumbnail.webp"))).toBe(true);
    expect(new Set(mirrored).size).toBeLessThanOrEqual(12);
  });
  test.describe("offline image cache", () => {
    test.use({ serviceWorkers: "allow" });

    test("product images are served from the service worker cache on the next visit", async ({
      page,
      context,
      baseURL,
    }) => {
      const thumbnail = `${baseURL}${firstProduct.thumbnail.replace("https://cdn.dummyjson.com/", "/img/")}`;
      const networkHits = new Map<string, number>();
      // Context routes also see requests made by the service worker.
      await context.route(/(cdn\.dummyjson\.com\/|\/img\/product-images\/)/, async (route) => {
        const url = route.request().url();
        networkHits.set(url, (networkHits.get(url) ?? 0) + 1);
        await route.fulfill({
          body: PIXEL,
          contentType: "image/png",
          headers: { "access-control-allow-origin": "*", "cache-control": "no-store" },
        });
      });

      await page.goto("/products");
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
          await new Promise((resolve) =>
            navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true })
          );
        }
      });
      // First controlled visit: the image is downloaded once and stored.
      await page.reload();
      const first = await page.waitForResponse(thumbnail);
      expect(first.fromServiceWorker()).toBe(true);
      await expect
        .poll(() => page.evaluate(async (url) => Boolean(await caches.match(url)), thumbnail))
        .toBe(true);
      const hitsAfterFirstVisit = networkHits.get(thumbnail) ?? 0;

      // Next visit: served from the cache, the network is not asked again.
      await page.reload();
      const second = await page.waitForResponse(thumbnail);
      expect(second.fromServiceWorker()).toBe(true);
      await expect(page.getByRole("img", { name: firstProduct.title }).first()).toBeVisible();
      expect(networkHits.get(thumbnail) ?? 0).toBe(hitsAfterFirstVisit);
    });
  });
});
