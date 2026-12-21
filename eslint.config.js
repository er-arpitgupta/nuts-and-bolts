import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";

/**
 * Layering is enforced with import restrictions (Feature-Sliced Design: app -> pages -> widgets ->
 * features -> entities -> shared). A lower layer may never import from a higher one.
 */
const layer = (forbidden) => ({
  "no-restricted-imports": [
    "error",
    {
      patterns: forbidden.map((name) => ({
        group: [`@/${name}/*`, `@/${name}`],
        message: `This layer must not import from "${name}" (see README: Architecture).`,
      })),
    },
  ],
});

export default defineConfig([
  globalIgnores([
    "**/dist",
    "**/coverage",
    "**/playwright-report",
    "**/test-results",
    "**/blob-report",
  ]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      jsxA11y.flatConfigs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: "latest",
      globals: globals.browser,
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { varsIgnorePattern: "^_", argsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "jsx-a11y/no-autofocus": "off",
      "react-refresh/only-export-components": ["error", { allowConstantExport: true }],
    },
  },
  // Feature-Sliced layers inside each app (apps/*/src/<layer>).
  {
    files: ["apps/*/src/shared/**/*.{ts,tsx}"],
    rules: layer(["entities", "features", "widgets", "pages", "app"]),
  },
  {
    files: ["apps/*/src/entities/**/*.{ts,tsx}"],
    rules: layer(["features", "widgets", "pages", "app"]),
  },
  { files: ["apps/*/src/features/**/*.{ts,tsx}"], rules: layer(["widgets", "pages", "app"]) },
  { files: ["apps/*/src/widgets/**/*.{ts,tsx}"], rules: layer(["pages", "app"]) },
  { files: ["apps/*/src/pages/**/*.{ts,tsx}"], rules: layer(["app"]) },
  {
    files: ["**/*.config.{js,ts}", "tooling/**/*.{ts,mjs}", "**/e2e/**/*.ts"],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // Playwright fixtures call `use()`, which is not the React hook of the same name.
    files: ["**/e2e/**/*.ts"],
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
  {
    files: ["**/*.test.{ts,tsx}", "**/src/test/**/*.{ts,tsx}"],
    languageOptions: { globals: { ...globals.node, ...globals.vitest } },
    rules: { "react-refresh/only-export-components": "off" },
  },
]);
