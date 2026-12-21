/**
 * Trade-only build settings (see `.env`); the shared ones live in `@nb/platform/config/env`.
 * Every VITE_* value ends up in browser code, so none of them may be a secret.
 */

/** Public origin of Nuts & Bolts Shop, the consumer storefront, without a trailing slash. */
export const SHOP_URL: string = (import.meta.env.VITE_SHOP_URL || "").replace(/\/+$/, "");
