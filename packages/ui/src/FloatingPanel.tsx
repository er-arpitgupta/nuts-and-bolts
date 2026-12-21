import { useLayoutEffect, useRef, type HTMLAttributes, type RefObject } from "react";
import { cn } from "@nb/platform/lib/cn";
import { computePlacement, hideFromTopLayer, showInTopLayer, type FloatingAlign } from "./floating";

interface FloatingPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** The element the panel opens from: a ref, or the element id. */
  anchor: RefObject<HTMLElement | null> | string;
  align?: FloatingAlign;
  /** "min": at least as wide as the anchor; "exact": the anchor's width. */
  matchWidth?: false | "min" | "exact";
  gap?: number;
  panelRef?: RefObject<HTMLDivElement | null>;
}

/**
 * A panel anchored to another element, rendered in the top layer and kept inside the viewport
 * (see `computePlacement`). Mount it while open; it re-measures on scroll, resize and when its
 * content changes size.
 */
export function FloatingPanel({
  anchor,
  align = "start",
  matchWidth = false,
  gap = 6,
  panelRef,
  className,
  style,
  children,
  ...props
}: FloatingPanelProps) {
  const ownRef = useRef<HTMLDivElement>(null);
  const ref = panelRef ?? ownRef;

  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const getAnchor = () =>
      typeof anchor === "string" ? document.getElementById(anchor) : anchor.current;
    showInTopLayer(panel);

    const place = () => {
      const target = getAnchor();
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (matchWidth === "exact") panel.style.width = `${rect.width}px`;
      if (matchWidth === "min") panel.style.minWidth = `${rect.width}px`;
      // Measure the natural size (honouring any CSS max-height) before capping it again.
      panel.style.maxHeight = "";
      panel.style.overflowY = "";
      const rtl = getComputedStyle(target).direction === "rtl";
      const placement = computePlacement({
        anchor: rect,
        panel: { width: panel.offsetWidth, height: panel.offsetHeight },
        viewport: { width: document.documentElement.clientWidth, height: window.innerHeight },
        align,
        rtl,
        gap,
      });
      panel.style.top = `${placement.top}px`;
      panel.style.left = `${placement.left}px`;
      panel.style.maxHeight = placement.maxHeight === null ? "" : `${placement.maxHeight}px`;
      panel.style.overflowY = placement.maxHeight === null ? "" : "auto";
      const x = align === "center" ? "center" : (align === "end") !== rtl ? "right" : "left";
      panel.style.transformOrigin = `${placement.side === "bottom" ? "top" : "bottom"} ${x}`;
      panel.dataset.side = placement.side;
    };

    place();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(place) : null;
    observer?.observe(panel);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      hideFromTopLayer(panel);
    };
  }, [anchor, align, matchWidth, gap, ref]);

  return (
    <div
      {...props}
      ref={ref}
      popover="manual"
      style={style}
      className={cn(
        // Reset the browser's popover styles; the caller supplies the look.
        "fixed inset-auto z-50 m-0 max-w-[calc(100vw-1rem)] overflow-visible border-0 bg-transparent p-0 text-fg",
        className
      )}
    >
      {children}
    </div>
  );
}
