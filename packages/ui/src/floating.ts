/**
 * Placement for floating panels (menus, listboxes, suggestion lists). Measured with
 * `getBoundingClientRect`, so a panel never runs off the screen: it opens below its anchor, flips
 * above when there is more room there, stays inside the viewport horizontally and gets a maximum
 * height when neither side fits.
 */

export type FloatingAlign = "start" | "end" | "center";

interface Placement {
  top: number;
  left: number;
  /** Set when the panel is taller than the room on the chosen side. */
  maxHeight: number | null;
  side: "top" | "bottom";
}

interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
}

export function computePlacement({
  anchor,
  panel,
  viewport,
  align = "start",
  rtl = false,
  gap = 6,
  margin = 8,
}: {
  anchor: Box;
  panel: { width: number; height: number };
  viewport: { width: number; height: number };
  /** Logical: "end" is the right edge in left-to-right languages and the left edge in RTL. */
  align?: FloatingAlign;
  rtl?: boolean;
  gap?: number;
  /** Minimum distance from the viewport edges. */
  margin?: number;
}): Placement {
  const below = Math.max(viewport.height - anchor.bottom - gap - margin, 0);
  const above = Math.max(anchor.top - gap - margin, 0);
  const side = panel.height <= below || below >= above ? "bottom" : "top";
  const room = side === "bottom" ? below : above;
  const height = Math.min(panel.height, room);
  const top = side === "bottom" ? anchor.bottom + gap : anchor.top - gap - height;

  const alignRight = align === "end" ? !rtl : rtl;
  const preferred =
    align === "center"
      ? anchor.left + anchor.width / 2 - panel.width / 2
      : alignRight
        ? anchor.right - panel.width
        : anchor.left;
  const maxLeft = viewport.width - panel.width - margin;
  const left = maxLeft < margin ? margin : Math.min(Math.max(preferred, margin), maxLeft);

  return {
    top: Math.round(top),
    left: Math.round(left),
    maxHeight: panel.height > room ? Math.floor(room) : null,
    side,
  };
}

/**
 * Shows the panel in the browser's top layer (HTML `popover`), above dialogs and outside every
 * scrolling or transformed ancestor, so nothing can clip it. Older browsers keep it in place.
 */
export function showInTopLayer(element: HTMLElement) {
  try {
    if (typeof element.showPopover === "function" && !element.matches(":popover-open")) {
      element.showPopover();
    }
  } catch {
    /* not supported or already shown */
  }
}

export function hideFromTopLayer(element: HTMLElement) {
  try {
    if (typeof element.hidePopover === "function" && element.matches(":popover-open")) {
      element.hidePopover();
    }
  } catch {
    /* not supported or already hidden */
  }
}
