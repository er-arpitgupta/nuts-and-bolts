/**
 * Registers `public/sw.js`, which keeps product images in a local cache: the image CDN sends
 * `Cache-Control: no-store`, so without it every visit downloads every picture again. Production
 * builds only (the dev server should always show fresh files).
 */
export function registerImageCache(): void {
  if (!import.meta.env.PROD || typeof navigator === "undefined") return;
  if (!("serviceWorker" in navigator)) return;
  const register = () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(() => undefined /* images still load from the network */);
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
