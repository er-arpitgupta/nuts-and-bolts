/// <reference types="vite/client" />

/** Trade-only build settings (the shared ones are declared in `@nb/platform/config/env`). */
interface ImportMetaEnv {
  /** Public origin of Nuts & Bolts Shop: canonical URL of the products both storefronts sell. */
  readonly VITE_SHOP_URL?: string;
}
