/**
 * Runtime configuration from Vite env variables (each app's `.env`, see `.env.example`). Every
 * VITE_* value is bundled into browser code, so none of them may be a secret.
 */
export const APP_NAME = import.meta.env.VITE_APP_NAME || "Nuts & Bolts";

/** Prefix of every persisted key, so each storefront's data is easy to find, clear and keep apart. */
export const STORAGE_PREFIX = import.meta.env.VITE_STORAGE_PREFIX || "nb:";

/** Public OAuth client id (not a secret); the fallback keeps local demos working. */
export const GOOGLE_CLIENT_ID: string =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "1089218055370-4v0ubbk73uslrvi02ng6d70bra7lhmrm.apps.googleusercontent.com";

export const CATALOG_API_URL: string =
  import.meta.env.VITE_CATALOG_API_URL || "https://dummyjson.com/products";

export const SITE_URL: string = (import.meta.env.VITE_SITE_URL || "").replace(/\/$/, "");

export const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || "support@nutsandbolts.example";
export const SUPPORT_PHONE = import.meta.env.VITE_SUPPORT_PHONE || "+1 (800) 555-0199";
/** Whether the server/build mirrors product images (read at call time so tests can stub it). */
export const imageMirrorEnabled = () => import.meta.env.VITE_IMAGE_MIRROR === "on";

declare global {
  /** Build-time settings (Vite env). Each app sets its own in its `.env` file. */
  interface ImportMetaEnv {
    /** Storefront name, e.g. "Nuts & Bolts Trade". */
    readonly VITE_APP_NAME?: string;
    /** Prefix of every localStorage key, e.g. "nb:"; keeps the storefronts' data apart. */
    readonly VITE_STORAGE_PREFIX?: string;
    readonly VITE_SUPPORT_EMAIL?: string;
    readonly VITE_SUPPORT_PHONE?: string;
    /** Google Identity Services client id (public). */
    readonly VITE_GOOGLE_CLIENT_ID?: string;
    /** DummyJSON-compatible catalogue endpoint. */
    readonly VITE_CATALOG_API_URL?: string;
    /** Public origin for canonical/Open Graph URLs and sitemap.xml. */
    readonly VITE_SITE_URL?: string;
    /** "on" when the server/build provides `/img/…` product-image copies (tooling/image-mirror.ts). */
    readonly VITE_IMAGE_MIRROR?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}
