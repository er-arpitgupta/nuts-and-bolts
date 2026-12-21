import { mirrorImageUrl } from "./image-url";

/**
 * Preloads an image the user is about to see on the current page (the product gallery's next and
 * previous pictures, after the main one has loaded). Each URL is requested once per session, at
 * low priority. Lists never prefetch: on the slow image CDN every extra request delays the images
 * that are actually on screen, so the catalogue requests only the thumbnails it renders.
 */
const requested = new Set<string>();

export function prefetchImage(url: string | null | undefined): void {
  const src = mirrorImageUrl(url);
  if (!src || requested.has(src) || typeof Image === "undefined") return;
  requested.add(src);
  const image = new Image();
  image.decoding = "async";
  image.fetchPriority = "low";
  image.src = src;
}

/** For tests: forget which URLs were requested. */
export const resetImagePrefetch = () => requested.clear();
