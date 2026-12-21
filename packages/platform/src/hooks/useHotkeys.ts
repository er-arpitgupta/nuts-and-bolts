import { useEffect, useRef } from "react";

export type HotkeyHandler = (event: KeyboardEvent) => void;

const isTypingTarget = (target: EventTarget | null) => {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return (
    element.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName) ||
    element.getAttribute("role") === "combobox"
  );
};

/**
 * Global keyboard shortcuts. Keys use the `KeyboardEvent.key` value with optional `mod+` (Ctrl on
 * Windows/Linux, ⌘ on macOS) or `shift+` prefixes, e.g. "mod+k", "/", "?", "g o" (sequence).
 * Plain keys are ignored while the user is typing in a field; `mod+` shortcuts always work.
 */
export function useHotkeys(bindings: Record<string, HotkeyHandler>, enabled = true): void {
  const latest = useRef(bindings);
  useEffect(() => {
    latest.current = bindings;
  });

  useEffect(() => {
    if (!enabled) return;
    let pending: string | null = null;
    let pendingTimer: ReturnType<typeof setTimeout> | undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const combo = `${mod ? "mod+" : ""}${event.shiftKey && key.length > 1 ? "shift+" : ""}${key}`;
      if (!mod && isTypingTarget(event.target)) return;
      if (event.altKey) return;

      const sequence = pending ? `${pending} ${combo}` : null;
      const handler = (sequence && latest.current[sequence]) || latest.current[combo];
      if (handler) {
        event.preventDefault();
        pending = null;
        handler(event);
        return;
      }
      const startsSequence = Object.keys(latest.current).some((binding) =>
        binding.startsWith(`${combo} `)
      );
      if (startsSequence && !mod) {
        pending = combo;
        clearTimeout(pendingTimer);
        pendingTimer = setTimeout(() => (pending = null), 1000);
      } else {
        pending = null;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(pendingTimer);
    };
  }, [enabled]);
}

export const isMac = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
