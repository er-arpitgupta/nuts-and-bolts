import { defineConfig } from "vitest/config";

/**
 * Runs every workspace's unit and component tests (each project keeps its own `test` settings in
 * its vite/vitest config). Coverage is collected across all projects, with thresholds on the domain
 * models and shared libraries.
 */
export default defineConfig({
  test: {
    projects: ["packages/platform", "packages/ui", "packages/commerce", "apps/trade", "apps/shop"],
    coverage: {
      provider: "v8",
      include: ["apps/*/src/**/*.{ts,tsx}", "packages/*/src/**/*.{ts,tsx}"],
      exclude: [
        "**/*.test.{ts,tsx}",
        "**/src/test/**",
        "**/src/locales/**",

        "apps/*/src/app/main.tsx",
      ],
      reporter: ["text-summary", "html"],
      thresholds: {
        "apps/*/src/entities/**/model/**": {
          statements: 85,
          branches: 75,
          functions: 85,
          lines: 85,
        },
        "packages/platform/src/lib/**": { statements: 80, branches: 70, functions: 80, lines: 80 },
      },
    },
  },
});
