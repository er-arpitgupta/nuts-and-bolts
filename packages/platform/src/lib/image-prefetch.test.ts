import { afterEach, describe, expect, it, vi } from "vitest";
import { prefetchImage, resetImagePrefetch } from "./image-prefetch";
import { mirrorImageUrl, originalImageUrl } from "./image-url";

const created: string[] = [];

class FakeImage {
  decoding = "";
  fetchPriority = "";
  set src(value: string) {
    created.push(value);
  }
}

const CDN_THUMB = "https://cdn.dummyjson.com/product-images/beauty/mascara/thumbnail.webp";
const CDN_FULL = "https://cdn.dummyjson.com/product-images/beauty/mascara/1.webp";
const MIRROR_THUMB = "/img/product-images/beauty/mascara/thumbnail.webp";

describe("image mirror URLs", () => {
  it("uses the CDN unless the server provides the mirror", () => {
    expect(mirrorImageUrl(CDN_THUMB)).toBe(CDN_THUMB);
    vi.stubEnv("VITE_IMAGE_MIRROR", "on");
    expect(mirrorImageUrl(CDN_THUMB)).toBe(MIRROR_THUMB);
  });

  it("mirrors thumbnails, and full-size images only where the server mirrors them", () => {
    const on = { enabled: true };
    expect(mirrorImageUrl(CDN_FULL, { ...on, mirrorFullSize: false })).toBe(CDN_FULL);
    expect(mirrorImageUrl(CDN_FULL, { ...on, mirrorFullSize: true })).toBe(
      "/img/product-images/beauty/mascara/1.webp"
    );
    expect(mirrorImageUrl("/assets/hero.webp", on)).toBe("/assets/hero.webp");
    expect(mirrorImageUrl(undefined, on)).toBe("");
  });

  it("maps mirrored URLs back to the CDN", () => {
    expect(originalImageUrl(MIRROR_THUMB)).toBe(CDN_THUMB);
    expect(originalImageUrl(CDN_THUMB)).toBeNull();
    expect(originalImageUrl("/assets/hero.webp")).toBeNull();
  });
});

describe("prefetchImage", () => {
  afterEach(() => {
    created.length = 0;
    resetImagePrefetch();
  });

  it("requests each image once per session and ignores empty URLs", () => {
    vi.stubGlobal("Image", FakeImage);
    prefetchImage(CDN_FULL);
    prefetchImage(CDN_FULL);
    prefetchImage(undefined);
    prefetchImage("");
    expect(created).toEqual([CDN_FULL]);
  });
});
