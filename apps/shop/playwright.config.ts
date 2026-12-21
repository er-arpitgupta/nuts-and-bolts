import { defineConfig, devices } from "@playwright/test";

// E2E_PORT / E2E_TAG let several runs work side by side (each gets its own build, port and output).
const PORT = Number(process.env.E2E_PORT) || 4174;
const TAG = process.env.E2E_TAG ? `-${process.env.E2E_TAG}` : "";
const isCI = Boolean(process.env.CI);

/**
 * End-to-end tests run against the production build (`vite preview`) with the catalogue API and
 * product images stubbed (see e2e/support.ts), so they are fast, deterministic and offline.
 * Locally they use the installed Chrome; CI installs Chromium with `npx playwright install`.
 */
export default defineConfig({
  testDir: "e2e",
  outputDir: `test-results${TAG}`,
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI
    ? [["github"], ["html", { open: "never", outputFolder: `playwright-report${TAG}` }]]
    : [["list"], ["html", { open: "never", outputFolder: `playwright-report${TAG}` }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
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
    command: `npx vite build --outDir dist${TAG} && npx vite preview --outDir dist${TAG} --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: process.env.PW_REUSE_SERVER === "1",
    timeout: 240_000,
  },
});
