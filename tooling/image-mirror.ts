import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

/**
 * Product-image mirror. The demo catalogue's image CDN is slow (about 1–2 s per request and
 * roughly 12 KB/s, measured) and sends `Cache-Control: no-store`, so a catalogue page of 12
 * thumbnails took 5–10 s. This plugin keeps a copy of the images and serves them from the app's
 * own origin under `/img/product-images/…` (see `src/shared/lib/image-url.ts`):
 *
 * - dev server: `/img/…` is served from the disk cache; a miss is fetched from the CDN once,
 *   stored and served. On start-up the catalogue thumbnails are mirrored in the background.
 * - build: every catalogue thumbnail is mirrored and emitted to `dist/img/…` (full-size gallery
 *   images stay on the CDN in production; the app falls back to the CDN for anything missing).
 *
 * Files live in `<repo>/node_modules/.cache/nb-images` (ignored by git and the file watcher), so each
 * image is downloaded once per machine. Set NB_IMAGE_MIRROR=0 to turn the mirror off.
 */

const CDN = "https://cdn.dummyjson.com/";
const ROUTE = "/img/";
const ALLOWED = "product-images/";
// One cache for the whole monorepo (both storefronts show the same CDN pictures).
const CACHE_DIR = fileURLToPath(new URL("../node_modules/.cache/nb-images", import.meta.url));
const CONCURRENCY = 4;
const TIMEOUT_MS = 30_000;
const IMMUTABLE = "public, max-age=31536000, immutable";

const enabled = () => process.env.NB_IMAGE_MIRROR !== "0" && !process.env.VITEST;

/** Cache file for a CDN path; null when the path is not a product image or tries to escape. */
function cacheFile(path: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return null;
  }
  if (!decoded.startsWith(ALLOWED) || decoded.includes("\0")) return null;
  const file = normalize(join(CACHE_DIR, decoded));
  return file.startsWith(CACHE_DIR + sep) ? file : null;
}

const inFlight = new Map<string, Promise<Buffer | null>>();
let tempCounter = 0;

/** Returns the image (from disk, or downloaded once and stored); null if the CDN fails. */
function mirror(path: string): Promise<Buffer | null> {
  const file = cacheFile(path);
  if (!file) return Promise.resolve(null);
  const pending = inFlight.get(file);
  if (pending) return pending;
  const task = (async () => {
    if (existsSync(file)) return readFile(file);
    try {
      const response = await fetch(CDN + path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !type.startsWith("image/")) return null;
      const body = Buffer.from(await response.arrayBuffer());
      await mkdir(dirname(file), { recursive: true });
      // Write to a temporary file first so an interrupted download never leaves a broken image.
      const temp = `${file}.${process.pid}-${++tempCounter}.tmp`;
      await writeFile(temp, body);
      await rename(temp, file).catch(() => undefined);
      return body;
    } catch {
      return null;
    }
  })().finally(() => inFlight.delete(file));
  inFlight.set(file, task);
  return task;
}

async function mirrorAll(paths: readonly string[]): Promise<{ ok: number; failed: number }> {
  let ok = 0;
  let failed = 0;
  const queue = [...paths];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
        if (await mirror(path)) ok++;
        else failed++;
      }
    })
  );
  return { ok, failed };
}

/** The shared product fixture, used when the catalogue API is unreachable. */
const FIXTURE = fileURLToPath(
  new URL("../packages/test-utils/fixtures/products.json", import.meta.url)
);

type Listed = { thumbnail?: string; category?: string };

/**
 * Thumbnail paths of the storefront's catalogue (from the API, or the shared fixture when offline).
 * `categories` limits them to the channel's categories (each app sells only part of the catalogue).
 */
async function catalogueThumbnails(
  apiUrl: string,
  categories?: readonly string[]
): Promise<string[]> {
  const toPaths = (products: Listed[]) =>
    products
      .filter((product) => !categories || categories.includes(product.category ?? ""))
      .map((product) => product.thumbnail ?? "")
      .filter((url) => url.startsWith(CDN + ALLOWED))
      .map((url) => url.slice(CDN.length));
  try {
    const separator = apiUrl.includes("?") ? "&" : "?";
    const response = await fetch(`${apiUrl}${separator}limit=0&select=thumbnail,category`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await response.json()) as { products?: Listed[] };
    if (Array.isArray(data.products)) return toPaths(data.products);
  } catch {
    /* fall back to the fixture */
  }
  try {
    const fixture = JSON.parse(await readFile(FIXTURE, "utf8")) as { products: Listed[] };
    return toPaths(fixture.products);
  } catch {
    return [];
  }
}

/** `categories`: mirror only the thumbnails of these categories (the storefront's channel). */
export function imageMirror(
  apiUrl: string,
  { categories }: { categories?: readonly string[] } = {}
): Plugin[] {
  return [
    {
      // Tells the app the `/img/…` copies exist. A server started without this plugin (or with
      // NB_IMAGE_MIRROR=0) leaves it unset, and the app loads images straight from the CDN.
      name: "image-mirror:flag",
      config() {
        if (enabled()) process.env.VITE_IMAGE_MIRROR = "on";
      },
    },
    {
      name: "image-mirror:serve",
      apply: "serve",
      configureServer(server) {
        if (!enabled()) return;
        server.middlewares.use(ROUTE, (request, response, next) => {
          const path = (request.url ?? "").split("?")[0]!.replace(/^\//, "");
          if (!cacheFile(path)) {
            next();
            return;
          }
          void mirror(path).then((body) => {
            if (!body) {
              response.statusCode = 404;
              response.end();
              return;
            }
            response.setHeader("Content-Type", path.endsWith(".webp") ? "image/webp" : "image/*");
            response.setHeader("Cache-Control", IMMUTABLE);
            response.end(body);
          });
        });
        // Warm the cache in the background so the first catalogue visit is already local.
        void catalogueThumbnails(apiUrl, categories).then(async (paths) => {
          const { ok, failed } = await mirrorAll(paths);
          server.config.logger.info(
            `[image-mirror] ${ok} thumbnails ready${failed ? `, ${failed} unavailable` : ""}`,
            { timestamp: true }
          );
        });
      },
    },
    {
      name: "image-mirror:build",
      apply: "build",
      async generateBundle() {
        if (!enabled()) return;
        const paths = await catalogueThumbnails(apiUrl, categories);
        const started = Date.now();
        const { ok, failed } = await mirrorAll(paths);
        for (const path of paths) {
          const file = cacheFile(path);
          if (file && existsSync(file)) {
            this.emitFile({
              type: "asset",
              fileName: `img/${decodeURIComponent(path)}`,
              source: await readFile(file),
            });
          }
        }
        this.info(
          `mirrored ${ok} thumbnails into dist/img in ${Math.round((Date.now() - started) / 1000)} s` +
            (failed ? ` (${failed} unavailable, served from the CDN instead)` : "")
        );
      },
    },
  ];
}
