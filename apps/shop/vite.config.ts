/// <reference types="vitest/config" />
import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import { CHANNEL_CATEGORIES } from "../../packages/commerce/src/product/channels";
import { imageMirror } from "../../tooling/image-mirror";

/** Public, indexable routes for sitemap.xml (account, checkout and auth pages are excluded). */
const PUBLIC_ROUTES = [
  "/",
  "/products",
  "/deals",
  "/new",
  "/bestsellers",
  "/gift-cards",
  "/blog",
  "/stores",
  "/help",
  "/contact",
  "/policies/shipping",
  "/policies/returns",
  "/policies/privacy",
  "/policies/terms",
  "/policies/cookies",
];

const PRIVATE_ROUTES = [
  "/account",
  "/admin",
  "/cart",
  "/checkout",
  "/login",
  "/register",
  "/forgot-password",
  "/order-status",
  "/search",
  "/compare",
  "/wishlist",
];

/**
 * Emits robots.txt and, when VITE_SITE_URL is set, sitemap.xml at build time. Sitemap URLs must be
 * absolute, so the sitemap is skipped without a public origin.
 */
function seoFiles(siteUrl: string | undefined): Plugin {
  return {
    name: "seo-files",
    apply: "build",
    generateBundle() {
      const base = (siteUrl ?? "").replace(/\/$/, "");
      const robots = [
        "User-agent: *",
        ...PRIVATE_ROUTES.map((route) => `Disallow: ${route}`),
        ...(base ? ["", `Sitemap: ${base}/sitemap.xml`] : []),
        "",
      ].join("\n");
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });

      if (base) {
        const urls = PUBLIC_ROUTES.map((route) => `  <url><loc>${base}${route}</loc></url>`).join(
          "\n"
        );
        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
      }
    },
  };
}

/** Long-lived vendor chunks, so app releases don't invalidate the framework download. */
function manualChunks(id: string): string | undefined {
  // Rollup's CommonJS helpers are shared by every CommonJS package; pin them to the React chunk so
  // two vendor chunks can never import each other (such a cycle once caused a production-only white
  // screen; tooling/check-bundle.mjs now fails the build on chunk cycles).
  if (id.includes("commonjsHelpers")) return "react";
  // One chunk per language ("locale-en", "locale-fr"…); the bundle guard checks they stay lazy.
  const locale = /[\\/]locales[\\/]([a-z]{2})(?:[\\/]|\.ts)/.exec(id);
  if (locale) return `locale-${locale[1]}`;
  if (!id.includes("node_modules")) return undefined;
  if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
  if (/[\\/]node_modules[\\/](react-router|cookie|set-cookie-parser)[\\/]/.test(id))
    return "router";
  if (/[\\/]node_modules[\\/](@tanstack|zustand)[\\/]/.test(id)) return "data";
  return undefined;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [
      react(),
      tailwindcss(),
      seoFiles(env.VITE_SITE_URL),
      imageMirror(env.VITE_CATALOG_API_URL || "https://dummyjson.com/products", {
        categories: CHANNEL_CATEGORIES.shop,
      }),
    ],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: {
      port: 5174,
      // Scratch scripts and test output must not trigger reloads; OneDrive can briefly lock them,
      // which crashes the file watcher (EBUSY).
      watch: {
        ignored: [
          /[\\/](?:shop|b2b_ecom|nuts-and-bolts)[\\/][^\\/]+\.(?:m?js|cjs|png|txt|log|json)$/,
          "**/tmp-*",
          "**/debug*",
          "**/dist-*/**",
          "**/test-results*/**",
          "**/playwright-report*/**",
          "**/coverage/**",
        ],
      },
    },
    preview: { port: 4174 },
    build: {
      target: "es2022",
      rollupOptions: {
        // Merge tiny shared chunks (single icons, small helpers) to avoid dozens of requests.
        output: { manualChunks, experimentalMinChunkSize: 12_000 },
      },
    },
    test: {
      name: "@nb/shop",
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      include: ["src/**/*.test.{ts,tsx}"],
      css: false,
      restoreMocks: true,
      unstubGlobals: true,
      unstubEnvs: true,
    },
  };
});
