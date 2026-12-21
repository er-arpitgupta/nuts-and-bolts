import { useEffect } from "react";
import { APP_NAME, SITE_URL } from "../config/env";

interface PageMeta {
  title?: string;
  description?: string;
  /** Path for the canonical URL; defaults to the current path without the query string. */
  canonicalPath?: string;
  /** Absolute canonical URL, e.g. the other storefront's page for a product both sell. */
  canonicalUrl?: string;
  image?: string;
  noIndex?: boolean;
  /** Structured data (schema.org) serialised into a JSON-LD script. */
  jsonLd?: Record<string, unknown> | null;
}

function setMeta(attribute: "name" | "property", key: string, content: string | undefined) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!content) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.content = content;
}

/** Per-page title, description, canonical link, Open Graph/Twitter tags and JSON-LD (SEO). */
export function usePageMeta({
  title,
  description,
  canonicalPath,
  canonicalUrl,
  image,
  noIndex,
  jsonLd,
}: PageMeta) {
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const fullTitle = title ? `${title} · ${APP_NAME}` : APP_NAME;
    document.title = fullTitle;
    setMeta("name", "description", description);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", description);
    setMeta("name", "robots", noIndex ? "noindex, nofollow" : undefined);
    if (image) setMeta("property", "og:image", image);

    const path = canonicalPath ?? window.location.pathname;
    const url = canonicalUrl ?? `${SITE_URL || window.location.origin}${path}`;
    setMeta("property", "og:url", url);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = Object.assign(document.createElement("link"), { rel: "canonical" });
      document.head.append(canonical);
    }
    canonical.href = url;

    let script = document.getElementById("page-jsonld");
    if (jsonLdText) {
      if (!script) {
        script = Object.assign(document.createElement("script"), {
          id: "page-jsonld",
          type: "application/ld+json",
        });
        document.head.append(script);
      }
      script.textContent = jsonLdText;
    } else script?.remove();
  }, [title, description, canonicalPath, canonicalUrl, image, noIndex, jsonLdText]);
}
