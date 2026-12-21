/** Result of sharing a link: shared through the device's share sheet, copied, or neither. */
type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/** Copies text to the clipboard; false when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Whether the device has a native share sheet (phones and some desktop browsers). */
export const canShareNatively = () =>
  typeof navigator !== "undefined" && typeof navigator.share === "function";

/**
 * Opens the native share sheet when there is one, otherwise copies the link. A dismissed share
 * sheet is "cancelled" (not an error).
 */
export async function shareLink(data: {
  url: string;
  title: string;
  text?: string;
}): Promise<ShareResult> {
  if (canShareNatively()) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  return (await copyText(data.url)) ? "copied" : "failed";
}

/** Absolute URL of an app path, for links shared outside the site. */
export const absoluteUrl = (path: string, origin: string = window.location.origin) =>
  new URL(path, origin).toString();
