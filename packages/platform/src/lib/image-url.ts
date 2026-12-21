import { imageMirrorEnabled } from "../config/env";

/**
 * Product images come from a slow third-party CDN (about 1–2 s per request, roughly 12 KB/s with
 * no browser caching). The build mirrors every catalogue thumbnail into `dist/img/` and the dev
 * server mirrors images on first request (see `tooling/image-mirror.ts`), so the app loads them
 * from its own origin. `Img` falls back to the CDN when a mirrored file is missing.
 *
 * Production mirrors thumbnails only (the full-size gallery images would make the build download
 * hundreds of megabytes over that CDN); the dev server mirrors everything on demand. Mirroring is
 * used only when the server says it has the copies (`VITE_IMAGE_MIRROR=on`, set by the plugin).
 */
export const IMAGE_CDN = "https://cdn.dummyjson.com/";
const MIRROR_PATH = "img/";
const MIRRORED = "product-images/";

const base = () => import.meta.env.BASE_URL ?? "/";
const mirrorAvailable = imageMirrorEnabled;

export function mirrorImageUrl(
  url: string | null | undefined,
  { mirrorFullSize = import.meta.env.DEV, enabled = mirrorAvailable() } = {}
): string {
  if (!url || !enabled || !url.startsWith(IMAGE_CDN + MIRRORED)) return url ?? "";
  const path = url.slice(IMAGE_CDN.length);
  const isThumbnail = /\/thumbnail\.\w+$/.test(path);
  return isThumbnail || mirrorFullSize ? `${base()}${MIRROR_PATH}${path}` : url;
}

/** The CDN address of a mirrored image (used when the mirror does not have the file). */
export function originalImageUrl(src: string | null | undefined): string | null {
  if (!src) return null;
  const marker = `${base()}${MIRROR_PATH}${MIRRORED}`;
  return src.startsWith(marker) ? IMAGE_CDN + src.slice(base().length + MIRROR_PATH.length) : null;
}
