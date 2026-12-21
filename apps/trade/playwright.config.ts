import { defineConfig, devices } from "@playwright/test";

// Override with E2E_PORT when the default preview port is taken.
const PORT = Number(process.env.E2E_PORT) || 4173;
const isCI = Boolean(process.env.CI);

/**
 * End-to-end tests run against the production build (`vite preview`) with the catalogue API and
 * product images stubbed (see e2e/support.ts), so they are fast, deterministic and offline.
 * Locally they use the installed Chrome; CI installs Chromium with `npx playwright install`.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  // Journeys sign in, seed data and load lazy chunks; give slow CI machines some headroom.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // The image service worker would bypass the page-level stubs; e2e/images.spec.ts opts back in.
    serviceWorkers: "block",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: isCI ? undefined : "chrome" },
      grepInvert: /@mobile-only/,
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], channel: isCI ? undefined : "chrome" },
      grep: /@mobile/,
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // Always test a fresh build; opt in to reuse with PW_REUSE_SERVER=1 when iterating on tests.
    reuseExistingServer: process.env.PW_REUSE_SERVER === "1",
    timeout: 240_000,
  },
});
