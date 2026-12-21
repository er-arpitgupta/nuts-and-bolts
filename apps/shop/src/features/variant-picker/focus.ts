import type { OptionKind } from "./model/selection";

const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Scrolls to an option group and focuses its radio (after "Add to cart" without a size…). */
export function focusOptionGroup(idPrefix: string, kind: OptionKind): void {
  const group = document.getElementById(`${idPrefix}-${kind}`);
  if (!group) return;
  const target =
    group.querySelector<HTMLInputElement>("input:checked") ??
    group.querySelector<HTMLInputElement>("input");
  group.scrollIntoView?.({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
  target?.focus({ preventScroll: true });
}
