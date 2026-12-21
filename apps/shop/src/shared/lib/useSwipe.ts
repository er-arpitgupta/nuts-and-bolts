import { useRef, type PointerEvent } from "react";

/**
 * Horizontal swipe on touch screens (carousels, image galleries). Spread the returned handlers on
 * the element and give it `touch-action: pan-y` (Tailwind `touch-pan-y`) so vertical scrolling
 * still works. Right-to-left layouts swap the directions.
 */
export function useSwipe({
  onNext,
  onPrevious,
  threshold = 40,
}: {
  onNext: () => void;
  onPrevious: () => void;
  /** Minimum horizontal distance in px. */
  threshold?: number;
}) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === "mouse") return;
      start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const origin = start.current;
      start.current = null;
      if (!origin || origin.id !== event.pointerId) return;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
      if (rtl ? dx > 0 : dx < 0) onNext();
      else onPrevious();
    },
    onPointerCancel() {
      start.current = null;
    },
  };
}
