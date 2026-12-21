# Nuts & Bolts — Trade (B2B) and Shop (B2C) storefronts

Two e-commerce front ends built from one monorepo with **React 19, TypeScript and Tailwind CSS
v4**, sharing a platform of packages for i18n, design system and commerce building blocks.

| Storefront                                         | Audience                        | Live app                                                                     |
| -------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------- |
| **Nuts & Bolts Trade** (`apps/trade`, `@nb/trade`) | Business buyers (B2B wholesale) | [nuts-and-bolts-trade.netlify.app](https://nuts-and-bolts-trade.netlify.app) |
| **Nuts & Bolts Shop** (`apps/shop`, `@nb/shop`)    | Consumers (B2C retail)          | [nuts-and-bolts-shop.netlify.app](https://nuts-and-bolts-shop.netlify.app)   |

There is no backend. Accounts, carts, orders and everything else live in versioned, cross-tab
synced `localStorage` stores behind API-shaped entity modules; the catalogue comes from the public
[DummyJSON](https://dummyjson.com/docs/products) API. Payments, e-mails and deliveries are
simulated, so the mock layer can be replaced by real services without UI changes.

---

## Contents

- [Features](#features)
  - [Shared by both storefronts](#shared-by-both-storefronts)
  - [Nuts & Bolts Trade (B2B)](#nuts--bolts-trade-b2b)
  - [Nuts & Bolts Shop (B2C)](#nuts--bolts-shop-b2c)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Environment variables](#environment-variables)
- [Testing](#testing)
- [Deployment (Netlify)](#deployment-netlify)
- [Limitations](#limitations)
- [License](#license)

---

## Features

### Shared by both storefronts

| Feature                           | What it does                                                                                                                                                                          | Implemented in                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Light / dark / system theme       | Saved theme, language and text direction applied before the first paint (no flash)                                                                                                    | `apps/*/index.html`, `packages/platform/src/theme/theme.ts`, `packages/platform/src/preferences/store.ts`                |
| 16 languages + RTL                | English plus 15 languages (Arabic right-to-left); typed keys; one lazy chunk per language and bundle                                                                                  | `packages/platform/src/i18n/`, `packages/ui/src/locales/`, `packages/commerce/src/locales/`, `apps/*/src/locales/`       |
| Preferences                       | Theme, language and currency menus and preferences form                                                                                                                               | `packages/commerce/src/preferences/`, `packages/platform/src/preferences/store.ts`                                       |
| Design system                     | Buttons, dialogs, forms, selects, tabs, data table, bar chart, pagination, popovers, toasts, empty states…                                                                            | `packages/ui/src/`, `packages/ui/src/styles.css`                                                                         |
| Catalogue client and query engine | Product model, DummyJSON client, search, filters, sorts and facets per channel                                                                                                        | `packages/commerce/src/product/`, `apps/*/src/entities/product/`                                                         |
| URL as state                      | Search, filters, sort and page kept in the URL; remembers the last query per list                                                                                                     | `packages/platform/src/hooks/useUrlState.ts`, `packages/platform/src/hooks/useDataList.ts`                               |
| Responsive listings               | Grid or list on desktop, list on phones                                                                                                                                               | `apps/trade/src/pages/catalog/`, `apps/shop/src/widgets/listing/`                                                        |
| Search with suggestions           | Search box with suggestions and recent searches                                                                                                                                       | `packages/commerce/src/search/`                                                                                          |
| Product comparison                | Compare toggle, tray and page                                                                                                                                                         | `packages/commerce/src/compare/`, `apps/*/src/pages/compare/`                                                            |
| Help centre and contact           | Searchable help topics, contact form, support sidebar and branch locator                                                                                                              | `packages/commerce/src/help/`, `packages/commerce/src/contact/`, `packages/commerce/src/location/`                       |
| Accounts                          | Validation, addresses, countries, PBKDF2 password hashing, strength meter                                                                                                             | `packages/commerce/src/account/`                                                                                         |
| Notifications                     | Notification store, bell and texts                                                                                                                                                    | `packages/commerce/src/notification/`                                                                                    |
| Error pages                       | Not-found and route error pages                                                                                                                                                       | `packages/commerce/src/errors/`                                                                                          |
| SEO and link previews             | Per-page title, description, canonical, Open Graph/Twitter and JSON-LD; static Open Graph tags and a 1200×630 preview card for crawlers; `robots.txt` and `sitemap.xml` at build time | `packages/platform/src/hooks/usePageMeta.ts`, `apps/*/index.html`, `apps/*/public/og-image.png`, `apps/*/vite.config.ts` |
| Fast product images               | Thumbnails mirrored to the app origin at build time, CDN retry, prefetching, service-worker cache in production                                                                       | `tooling/image-mirror.ts`, `packages/platform/src/lib/image-*.ts`, `apps/*/public/sw.js`                                 |
| Installable app                   | Web app manifest and icons                                                                                                                                                            | `apps/*/public/manifest.webmanifest`, `apps/*/public/icon-*.png`                                                         |
| Persisted stores                  | Versioned, cross-tab synced `localStorage` stores                                                                                                                                     | `packages/platform/src/lib/persisted-store.ts`                                                                           |
| Helpers                           | Money, dates, CSV, downloads, slugs, pagination, view transitions, `cn()`                                                                                                             | `packages/platform/src/lib/`                                                                                             |
| Bundle guard                      | Fails the build on chunk cycles, eager language chunks or first-load JS over budget                                                                                                   | `tooling/check-bundle.mjs`                                                                                               |
| Translation checker               | Same keys, placeholders, tags and plural shapes as English in every language                                                                                                          | `tooling/i18n-check.mjs`                                                                                                 |

### Nuts & Bolts Trade (B2B)

122 products (food service, kitchen, electronics, furniture, home and sports supplies) with
account-specific pricing, approval workflows and credit terms. Paths are relative to
`apps/trade/src/`.

| Feature                       | What it does                                                                                                                                         | Implemented in                                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Home                          | Campaign hero, category tiles, benefits, "Frequently re-ordered by your company" / "Popular with trade buyers" and deal rails                        | `pages/home/`, `widgets/product-rail/`                                                                                             |
| Catalogue                     | Search-as-you-type, faceted filters (category, brand, availability, price, minimum order), sort orders, URL state                                    | `pages/catalog/`                                                                                                                   |
| Product page                  | Gallery, details tabs, stock per branch, purchase panel                                                                                              | `pages/product/`, `features/add-to-cart/AddToCart.tsx`                                                                             |
| Trade pricing                 | Prices after sign-in; volume tiers (5/10/15 % off), minimum order quantities, pack sizes, "add N more to save" nudges, tax-exempt companies          | `entities/product/model/pricing.ts`, `entities/product/ui/ProductParts.tsx`                                                        |
| Quick order                   | Order by SKU lines, paste from a spreadsheet or upload a CSV                                                                                         | `pages/quick-order/` (`model/parse.ts`, `ui/CsvUpload.tsx`, `ui/PasteInput.tsx`)                                                   |
| Cart                          | Cart page and drawer, quoted (locked) lines, undo                                                                                                    | `pages/cart/`, `widgets/cart-drawer/CartDrawer.tsx`, `entities/cart/`                                                              |
| Checkout                      | 3 steps: delivery or branch pick-up, on-account (Net 30/60) or card, PO number and requested date; saved draft                                       | `pages/checkout/`                                                                                                                  |
| Approvals and spending limits | Orders above a buyer's limit go to an approval queue (single or bulk decisions)                                                                      | `pages/approvals/`, `entities/order/model/rules.ts`, `entities/user/model/rules.ts`                                                |
| Requests for quote            | Quote requests with a buyer–seller conversation, expiry and accept-to-cart                                                                           | `pages/quotes/`, `entities/quote/`                                                                                                 |
| Invoices and credit           | Invoices with overdue tracking, print and demo payment; credit checks                                                                                | `pages/invoices/`, `entities/invoice/`, `entities/order/model/credit.ts`                                                           |
| Orders                        | Order history with filters and CSV, detail with timeline, tracking, buy again, cancellation                                                          | `pages/orders/`, `entities/order/`                                                                                                 |
| Requisition lists             | Saved lists (incl. "Favourites"), add to list, save cart as list                                                                                     | `pages/lists/`, `entities/list/`, `features/lists/`                                                                                |
| Trade-account applications    | Apply with company, tax ID, contact, billing address and terms; operator approves (company + admin user, temporary password) or rejects; status page | `pages/auth/RegisterPage.tsx`, `pages/auth/ApplicationStatusPage.tsx`, `pages/admin/Application*Page.tsx`, `entities/application/` |
| Account dashboard             | KPIs, spend chart, attention items, quick actions, recent orders                                                                                     | `pages/account/DashboardPage.tsx`, `pages/account/ui/Dashboard*.tsx`                                                               |
| Account settings              | Profile and security, addresses, company and team, notifications, preferences                                                                        | `pages/account/`                                                                                                                   |
| Administration                | Company admins manage users, roles and limits; the operator reviews applications, prices quotes, fulfils orders and manages company credit           | `pages/admin/`                                                                                                                     |
| Sign-in and guards            | Login (with demo accounts), password recovery, guest/auth/permission route guards                                                                    | `pages/auth/`, `features/auth/`                                                                                                    |
| Command palette               | Keyboard-driven search and navigation                                                                                                                | `widgets/command-palette/CommandPalette.tsx`                                                                                       |
| Shell                         | Header, mobile menu and tab bar, footer, account navigation                                                                                          | `widgets/header/`, `widgets/footer/`, `widgets/account-nav/`                                                                       |
| Shared products               | Products also sold in the Shop are `noindex` here, with the Shop page as canonical                                                                   | `pages/product/model/product.ts`                                                                                                   |
| Demo data                     | Seeded companies, users, orders, quotes and invoices; legacy data migration                                                                          | `app/bootstrap/`                                                                                                                   |
| Routing                       | Lazy routes and legacy redirects                                                                                                                     | `app/router/routes.tsx`                                                                                                            |

### Nuts & Bolts Shop (B2C)

137 products (gadgets, fashion, beauty, watches, jewellery, home, sports and vehicles) with sale
prices, variants, reviews, rewards and a complete after-purchase experience; guests can check out
without an account. Paths are relative to `apps/shop/src/`.

| Feature                       | What it does                                                                                                                                  | Implemented in                                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Home and campaigns            | Campaign carousel (A/B tested), personalised rails                                                                                            | `pages/home/`, `entities/analytics/`                                                                                      |
| Flash sales and collections   | Flash sales with countdowns; deals, new arrivals and best sellers                                                                             | `widgets/flash-sales/`, `features/flash-sale/`, `pages/collections/`                                                      |
| Recommendations               | "Recommended for you", recently viewed, frequently bought together                                                                            | `entities/recommendation/`, `widgets/product-rail/`, `pages/product/ui/BundleOffer.tsx`                                   |
| Search                        | Typo- and synonym-tolerant search with suggestions                                                                                            | `pages/catalog/`, `entities/product/model/query.ts`                                                                       |
| Listings                      | Facets (category, brand, price, rating, discount, colour, size, availability), sorts, pagination or "load more", URL state                    | `widgets/listing/`, `pages/catalog/`                                                                                      |
| Quick view                    | Product preview without leaving the list                                                                                                      | `features/quick-view/`                                                                                                    |
| Product page                  | Zoomable gallery, colour and size variants with per-variant stock, pre-orders                                                                 | `pages/product/`, `features/variant-picker/`                                                                              |
| Size guide                    | Size charts                                                                                                                                   | `features/size-guide/`                                                                                                    |
| Reviews and Q&A               | Reviews with photos and helpful votes, questions and answers                                                                                  | `features/reviews/`, `features/qa/`                                                                                       |
| Delivery estimate             | Delivery date by postcode and store collection                                                                                                | `features/delivery-estimate/`                                                                                             |
| Alerts                        | Back-in-stock and price-drop alerts                                                                                                           | `features/product-alerts/`, `pages/alerts/`                                                                               |
| Pay-in-4 and subscribe & save | Instalment messaging and subscriptions                                                                                                        | `features/bnpl/`, `pages/product/ui/SubscribeOptions.tsx`, `entities/subscription/`                                       |
| Age check                     | 18+ gate for restricted products                                                                                                              | `features/age-gate/`                                                                                                      |
| Cart                          | Mini cart and cart page, save for later, gift wrap and message, upsell (A/B tested)                                                           | `pages/cart/`, `widgets/cart-drawer/`                                                                                     |
| Promotions                    | Codes and automatic offers (BOGO, free gift, free delivery), free-delivery progress                                                           | `features/promo-code/`, `entities/promotion/model/engine.ts`, `features/cart-pricing/`, `entities/cart/model/shipping.ts` |
| Abandoned-cart reminder       | Reminds shoppers about items left in the cart                                                                                                 | `features/cart-reminder/`                                                                                                 |
| Checkout                      | Guest or signed-in; delivery slots and click & collect; confirmation and receipt                                                              | `pages/checkout/`, `features/order-receipt/`                                                                              |
| Payments (simulated)          | Apple Pay, Google Pay, PayPal; cards with Luhn check and 3-D Secure; Klarna/Afterpay, UPI, iDEAL, cash on delivery                            | `features/payment/`, `pages/checkout/model/payment.ts`                                                                    |
| Gift cards and points         | Gift cards and reward points at checkout; gift card page                                                                                      | `pages/checkout/ui/GiftCardsField.tsx`, `pages/checkout/ui/PointsField.tsx`, `pages/gift-cards/`, `entities/gift-card/`   |
| Orders and tracking           | History, detail, tracking timeline, cancellation, guest order lookup                                                                          | `pages/orders/`, `widgets/order-details/`, `features/order-actions/`                                                      |
| Returns and exchanges         | Self-service returns, refund or store credit                                                                                                  | `pages/returns/`                                                                                                          |
| Sign-in                       | Password, Google or one-time code                                                                                                             | `pages/auth/`, `packages/commerce/src/account/google/`                                                                    |
| Account                       | Profile and security, addresses, saved cards, notifications, communication preferences                                                        | `pages/account/`, `entities/customer/`                                                                                    |
| Rewards and referrals         | Loyalty tiers, referral and affiliate landing pages                                                                                           | `pages/loyalty/`, `pages/affiliate/`                                                                                      |
| Wishlist                      | Wishlist with sharing                                                                                                                         | `pages/wishlist/`, `features/share/`                                                                                      |
| Privacy                       | Data export and account deletion; cookie consent                                                                                              | `pages/account/PrivacyPage.tsx`, `features/account-privacy/`, `features/consent/`                                         |
| Content                       | Journal (blog), lookbook, policy pages, store locator                                                                                         | `pages/blog/`, `pages/policies/`, `pages/stores/`                                                                         |
| Newsletter                    | Sign-up with double opt-in                                                                                                                    | `features/newsletter/`, `entities/newsletter/`                                                                            |
| Chat assistant                | Order tracking, FAQ answers and hand-off; understands typed messages in all 16 languages                                                      | `features/chat/`                                                                                                          |
| Gift registry                 | Create, share and shop registries                                                                                                             | `pages/registry/`, `entities/registry/`                                                                                   |
| Back office                   | Dashboard, order fulfilment, returns and refunds, review moderation, promotions, customers, analytics funnel and experiments (operators only) | `pages/admin/`                                                                                                            |
| Brand theme                   | Shop palette over the shared semantic tokens                                                                                                  | `app/styles/app.css`                                                                                                      |
| Demo data                     | Seeded customers, orders, reviews, promotions and content                                                                                     | `app/bootstrap/`                                                                                                          |
| Routing                       | Lazy routes, account/admin/auth layouts and redirects                                                                                         | `app/router/routes.tsx`, `app/layouts/`                                                                                   |

---

## Tech stack

| Area                    | Technology                                                         |
| ----------------------- | ------------------------------------------------------------------ |
| Language                | TypeScript 6 (strict), consumed as source by every workspace       |
| UI library              | React 19                                                           |
| Build tool / dev server | Vite 7 (one independent build per app) with the SWC React plugin   |
| Styling                 | Tailwind CSS v4 with semantic design tokens                        |
| Monorepo                | npm workspaces (`apps/*`, `packages/*`)                            |
| Architecture            | Feature-Sliced Design, enforced by ESLint import rules             |
| Unit / component tests  | Vitest 5, Testing Library, jsdom, V8 coverage                      |
| End-to-end tests        | Playwright (desktop Chrome + Pixel 7) with axe accessibility scans |
| Code quality            | ESLint 9 (typescript-eslint, jsx-a11y, react-hooks), Prettier 3    |
| CI                      | GitHub Actions (`.github/workflows/ci.yml`)                        |
| Hosting                 | Netlify (one site per storefront)                                  |
| Catalogue data          | DummyJSON products API                                             |

### Libraries and what they are used for

| Library                                                                                                             | Used for                                                                                 | Where                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `react`, `react-dom`                                                                                                | UI rendering                                                                             | every app and package                                                                                             |
| `react-router`                                                                                                      | Routing, links, lazy routes, URL search-param state                                      | `apps/*/src/app/router/`, `packages/platform/src/hooks/useUrlState.ts`                                            |
| `@tanstack/react-query`                                                                                             | Fetching and caching the catalogue                                                       | `packages/platform/src/api/query-client.ts`, `packages/commerce/src/product/`, `apps/*/src/entities/product/api/` |
| `zustand`                                                                                                           | Persisted, cross-tab synced stores (cart, orders, users, preferences, notifications, UI) | `packages/platform/src/lib/persisted-store.ts`, `apps/*/src/entities/*/model/`                                    |
| `lucide-react`                                                                                                      | Icons                                                                                    | `packages/ui/src/`, `packages/commerce/src/`, apps                                                                |
| `clsx`, `tailwind-merge`                                                                                            | `cn()` class-name helper                                                                 | `packages/platform/src/lib/cn.ts`                                                                                 |
| `@react-oauth/google`, `jwt-decode`                                                                                 | "Sign in with Google" and credential checks (Shop)                                       | `packages/commerce/src/account/google/`                                                                           |
| `@fontsource-variable/inter`, `noto-sans-arabic`, `noto-sans-devanagari`                                            | Self-hosted variable fonts for Latin, Arabic and Devanagari                              | `packages/ui/src/styles.css`                                                                                      |
| `tailwindcss`, `@tailwindcss/vite`, `prettier-plugin-tailwindcss`                                                   | Styling, Vite integration, class sorting                                                 | `apps/*/vite.config.ts`, `.prettierrc`                                                                            |
| `vite`, `@vitejs/plugin-react-swc`                                                                                  | Dev server and production builds                                                         | `apps/*/vite.config.ts`                                                                                           |
| `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/*`                                                      | Unit and component tests with coverage                                                   | `vitest.config.ts`, `packages/*/vitest.config.ts`, `packages/test-utils/`                                         |
| `@playwright/test`, `@axe-core/playwright`                                                                          | End-to-end and accessibility tests                                                       | `apps/*/playwright.config.ts`, `apps/*/e2e/`                                                                      |
| `esbuild`                                                                                                           | Loads the TypeScript dictionaries in the translation checker                             | `tooling/i18n-check.mjs`                                                                                          |
| `eslint`, `typescript-eslint`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` | Linting, layer boundaries and accessibility rules                                        | `eslint.config.js`                                                                                                |

---

## Architecture

- **Feature-Sliced Design.** Each app is layered `app → pages → widgets → features → entities`,
  with the shared packages below them. ESLint (`eslint.config.js`) enforces that a layer only
  imports from layers below it.
- **Shared packages, app-specific adapters.** `@nb/commerce` defines a channel-neutral
  `BaseProduct`, a catalogue client (`createCatalogClient`) and a query engine
  (`createCatalogEngine`); each app plugs in its own product type, filters and sort orders and
  connects shared components once with `configureCommerce` (`apps/*/src/app/commerce.ts`).
- **Packages as TypeScript source.** Packages have no build step; each app's Vite build compiles
  what it imports.
- **One catalogue, two channels.** `CHANNEL_CATEGORIES` (`packages/commerce/src/product/channels.ts`)
  assigns categories to Trade (122 products), Shop (137) or both (65 shared). Shared products keep
  the same id and slug; the Shop page is canonical and the Trade page `noindex`.
- **URL as state.** `useUrlState` gives typed query parameters, resets the page when a filter
  changes and remembers the last query per list; `useDataList` adds search, filters, sorting and
  pagination.
- **Mock backend with real boundaries.** UI code calls entity APIs (`placeOrder`, `approveOrder`,
  `requestReturn`, `evaluatePromotions`…) that validate, update stores and send notifications the
  way a server would. Pure rules (pricing tiers, promotions, totals, returns, loyalty) are unit
  tested.
- **Typed i18n in bundles.** Core (`@nb/ui`), commerce (`@nb/commerce`), Trade and Shop each ship
  English plus 15 languages; keys are checked at compile time and each language of each bundle is
  a lazy chunk.
- **Theme without flash.** An inline script in each `index.html` applies the saved theme, language
  and direction before React loads. The Shop overrides the semantic colour tokens with its palette.
- **Fast images.** The demo image CDN is slow and uncacheable, so `tooling/image-mirror.ts` mirrors
  each channel's thumbnails to the app's origin (`/img/…`); lists request only what they render, and
  a service worker caches product images in production.

---

## Project structure

```
nuts-and-bolts/
├── .github/workflows/ci.yml   Types, lint, format, i18n, unit tests, build, audit, then E2E
├── apps/
│   ├── trade/                 @nb/trade — Nuts & Bolts Trade (B2B)
│   │   ├── e2e/               Playwright specs (browse, auth, checkout, B2B workflows, images, preferences, a11y)
│   │   ├── public/            Icons, manifest, og-image.png, sw.js (image cache)
│   │   ├── src/
│   │   │   ├── app/           bootstrap (demo data), router, layouts, commerce config, styles, main.tsx
│   │   │   ├── pages/         one folder per route: page + ui/ + model/ (with tests)
│   │   │   ├── widgets/       header, footer, product card and rail, cart drawer, command palette, account nav
│   │   │   ├── features/      add to cart, lists, product picker, auth guards and sign-out
│   │   │   ├── entities/      product, user/company, application, cart, order, quote, invoice, list, notification
│   │   │   ├── shared/config/ app-specific environment values
│   │   │   ├── locales/       Trade strings (English source + 15 languages)
│   │   │   └── assets/        logo and hero image
│   │   ├── .env               public build-time settings (committed); .env.example documents overrides
│   │   ├── index.html         meta and Open Graph tags, pre-paint theme script
│   │   ├── netlify.toml       Netlify build settings for the Trade site
│   │   ├── playwright.config.ts
│   │   └── vite.config.ts     plugins (image mirror, robots/sitemap), chunking, dev/test settings
│   └── shop/                  @nb/shop — Nuts & Bolts Shop (B2C); same layout as trade
├── packages/
│   ├── platform/              @nb/platform — i18n engine, hooks, lib, theme, preferences, env, query client
│   ├── ui/                    @nb/ui — design system components, tokens and fonts, core strings
│   ├── commerce/              @nb/commerce — product model, catalogue client/engine, search, compare,
│   │                          help, contact, location, account, notifications, preferences, shell, errors
│   └── test-utils/            @nb/test-utils — test setup, render helpers, dictionary checks, product fixture
├── tooling/
│   ├── start.mjs              `npm start`: runs both dev servers side by side
│   ├── image-mirror.ts        Vite plugin that mirrors product thumbnails to the app origin
│   ├── check-bundle.mjs       Post-build bundle guard
│   └── i18n-check.mjs         Translation checker
├── eslint.config.js, .prettierrc, .editorconfig, .nvmrc
├── tsconfig.base.json, tsconfig.json, tsconfig.node.json
├── vitest.config.ts           Runs every workspace's tests
└── package.json               Workspaces and root scripts
```

### Shared package entry points

| Package          | Entry points                                                                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@nb/platform`   | `i18n`, `i18n/registry`, `api/*`, `config/*`, `hooks/*`, `lib/*`, `model/*`, `preferences/*`, `theme/*`                                                                                         |
| `@nb/ui`         | `.` (components), `styles.css`, `locales`, `locales/en`                                                                                                                                         |
| `@nb/commerce`   | `config`, `account`, `account/ui`, `account/google`, `product`, `compare`, `contact`, `errors/*`, `help`, `location`, `notification`, `preferences`, `search`, `shell`, `locales`, `locales/en` |
| `@nb/test-utils` | `setup`, `render`, `dictionary`, `fixtures/products.json`                                                                                                                                       |

---

## Getting started

Requirements: **Node.js 20.19+** (`.nvmrc` pins 22) and npm.

```bash
npm install
npm start              # both storefronts: Trade http://localhost:5173, Shop http://localhost:5174
npm run start:trade    # Trade only
npm run start:shop     # Shop only
```

> On Windows PowerShell with script execution disabled, use `npm.cmd` instead of `npm`.

### Demo accounts

Demo data is created on first visit (each app seeds its own). Both login pages offer one-click
demo sign-in.

**Trade** — clear the `localStorage` keys starting with `nb:` to start over.

| Role                          | E-mail                   | Password    | Try                                                            |
| ----------------------------- | ------------------------ | ----------- | -------------------------------------------------------------- |
| Buyer (spending limit $2,500) | `neha.sharma@gmail.com`  | `pass1234`  | Order above the limit and watch it go to approval              |
| Approver                      | `simran.kaur@gmail.com`  | `hello2025` | Approve or reject Neha's pending order                         |
| Store operator                | `arpit.gupta1@gmail.com` | `abcd1234`  | Review trade-account applications, price quotes, fulfil orders |
| Company admin (Globex)        | `amit.yadav@gmail.com`   | `test@123`  | Manage Globex users and spending limits                        |

**Shop** — clear the keys starting with `nbs:` to start over. Password for all: `Demo1234`.

| Account                         | E-mail                          | Try                                                                    |
| ------------------------------- | ------------------------------- | ---------------------------------------------------------------------- |
| Returning customer              | `emma@example.com`              | Orders, tracking, a return, rewards, saved cards, a subscription       |
| New customer (referred by Emma) | `liam@example.com`              | First-order code `WELCOME10`                                           |
| Store operator                  | `operator@nutsandbolts.example` | Back office: ship orders, refund returns, moderate reviews, promotions |

Guests can shop and check out without an account. Promotion codes: `SAVE20`, `FREESHIP`,
`BEAUTY15`, `PAIRUP`, `EMMA15`; the gift card `GIFT-2026-DEMO-0050` holds $50.

---

## Scripts

Run from the repository root.

| Command                                     | What it does                                                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `npm start`                                 | Development servers of both storefronts with hot reload                                                                            |
| `npm run start:trade` / `start:shop`        | Development server of one storefront                                                                                               |
| `npm run build`                             | Production build of both apps, each followed by the bundle guard (no chunk cycles, language chunks lazy, initial JS ≤ 190 kB gzip) |
| `npm run typecheck`                         | `tsc -b` across every package, app and tooling project                                                                             |
| `npm run lint`                              | ESLint (layer boundaries, a11y, hooks) with zero warnings allowed                                                                  |
| `npm run format` / `format:check`           | Prettier write / check                                                                                                             |
| `npm run i18n:check`                        | Every bundle and language: same keys, placeholders, tags and plural shapes as English                                              |
| `npm test` / `test:watch` / `test:coverage` | Unit and component tests of all workspaces (Vitest)                                                                                |
| `npm run test:e2e`                          | Builds, serves and runs Playwright for both apps                                                                                   |
| `npm run check`                             | Everything CI runs before the E2E job                                                                                              |

Per app: `npm run <script> -w @nb/trade` (or `-w @nb/shop`), e.g. `npm run preview -w @nb/shop`.

---

## Environment variables

Each app reads `apps/<app>/.env` (committed, public values) and an optional git-ignored
`.env.local`. Every `VITE_*` value is bundled into browser code — never put secrets there.

| Variable                | Purpose                                                                                                                        | Default                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| `VITE_APP_NAME`         | Storefront name (logo tag, page titles)                                                                                        | per app                                   |
| `VITE_STORAGE_PREFIX`   | Prefix of every `localStorage` key                                                                                             | `nb:` (Trade), `nbs:` (Shop)              |
| `VITE_CATALOG_API_URL`  | DummyJSON-compatible catalogue endpoint                                                                                        | `https://dummyjson.com/products`          |
| `VITE_SITE_URL`         | Public origin for absolute canonical / Open Graph URLs (also used in `index.html` as `%VITE_SITE_URL%`); enables `sitemap.xml` | empty locally; the site URL on Netlify    |
| `VITE_SHOP_URL`         | Trade only: canonical origin of products both storefronts sell                                                                 | `https://nuts-and-bolts-shop.netlify.app` |
| `VITE_GOOGLE_CLIENT_ID` | Shop only: Google Identity Services client id                                                                                  | demo client id                            |
| `NB_IMAGE_MIRROR`       | Build/dev only: `0` turns the product-image mirror off                                                                         | on                                        |

---

## Testing

| Layer      | Where                                               | Covers                                                                                                                                                                                          |
| ---------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit       | `**/model/*.test.ts`, `packages/*/src/**/*.test.ts` | Pricing, promotions, totals, shipping and tax; order, approval, invoice, quote, return and application workflows; loyalty, gift cards, subscriptions; search and facets; i18n parity            |
| Component  | `**/*.test.tsx`                                     | Design-system components, URL state, purchase and checkout forms, page logic                                                                                                                    |
| End-to-end | `apps/trade/e2e/`, `apps/shop/e2e/`                 | Browsing with stateful URLs, sign-in and guards, checkouts (approval, guest, wallets, BNPL, gift cards, points), quotes, returns, back office, preferences and RTL, axe scans in light and dark |

Over 690 unit and component tests; 49 Trade and 94 Shop end-to-end tests. E2E tests never touch
the real network: the catalogue and images come from `packages/test-utils/fixtures/products.json`.
The first E2E run needs a browser: `npx playwright install chromium`. `E2E_PORT` and `E2E_TAG` let
several E2E runs work side by side.

---

## Deployment (Netlify)

Each storefront is its own Netlify site linked to this repository:

| Site  | Live URL                                 | Config                    |
| ----- | ---------------------------------------- | ------------------------- |
| Trade | https://nuts-and-bolts-trade.netlify.app | `apps/trade/netlify.toml` |
| Shop  | https://nuts-and-bolts-shop.netlify.app  | `apps/shop/netlify.toml`  |

1. **Add new project → Import from Git**, pick this repository and select the app. **Package
   directory** = `apps/<app>`, **Base directory** = empty; `netlify.toml` supplies the build
   command and publish directory.
2. Trade only: `VITE_SHOP_URL` defaults to https://nuts-and-bolts-shop.netlify.app
   (`apps/trade/.env`); set it in the site's environment variables only if the Shop moves.
3. Repeat for the other app.

The build command sets `VITE_SITE_URL` to the site's primary URL (Netlify's `$URL`), so canonical
URLs, `sitemap.xml` and the Open Graph tags in `index.html` are absolute — LinkedIn and other link
previews require that. A commit rebuilds a site only when its app, `packages/`, `tooling/` or the
dependencies changed.

**Link previews:** each `index.html` repeats the home page's title and description
(`home.title`, `home.metaDescription`) in its static tags, and `apps/<app>/public/og-image.png` is
the storefront's light thumbnail from the portfolio (`er-arpitgupta.github.io/src/assets/images/`
`nb-trade-light.webp` / `nb-shop-light.webp`) scaled to 1200×630. After changing either, refresh
LinkedIn's cache with the [Post Inspector](https://www.linkedin.com/post-inspector/).

---

## Limitations

This is a front-end showcase. Before production use it needs:

- **A backend.** Password hashes (PBKDF2), sessions, roles, orders and promotions in
  `localStorage` can be read and changed by anyone using the browser. The entity `api/` modules
  define the operations a server should own.
- **Server-side Google token verification** (the client checks audience, issuer, expiry and e-mail
  verification; only a server can verify the signature).
- **Real payments, e-mail and SMS.** Cards, wallets, pay-later, one-time codes and receipts are
  simulated.
- **Live exchange rates and translated product data.** Rates are fixed references; product names
  and descriptions come from the supplier in English.

---

## License

MIT
