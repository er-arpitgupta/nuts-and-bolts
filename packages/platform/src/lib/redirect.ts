/**
 * Only same-origin paths are accepted as a post-login redirect (SEC-08). Rejects absolute URLs,
 * protocol-relative URLs (`//evil.com`) and backslash tricks (`/\evil.com`).
 */
export function safeRedirect(target: unknown, fallback = "/"): string {
  const value = String(target ?? "").trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if ([...value].some((char) => char.charCodeAt(0) < 32)) return fallback;
  try {
    const url = new URL(value, "https://placeholder.invalid");
    if (url.origin !== "https://placeholder.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
