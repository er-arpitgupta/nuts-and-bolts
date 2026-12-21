import { describe, expect, it } from "vitest";
import { ignoreSkippedViewTransitions, isSkippedViewTransition } from "./view-transitions";

const rejection = (reason: unknown) => {
  const event = new Event("unhandledrejection", { cancelable: true });
  Object.defineProperty(event, "reason", { value: reason });
  return event;
};

describe("skipped view transitions", () => {
  it("recognises only aborted view transitions", () => {
    expect(isSkippedViewTransition({ name: "AbortError", message: "Transition was skipped" })).toBe(
      true
    );
    expect(isSkippedViewTransition({ name: "AbortError", message: "The user aborted" })).toBe(
      false
    );
    expect(isSkippedViewTransition(new Error("Transition was skipped"))).toBe(false);
    expect(isSkippedViewTransition(undefined)).toBe(false);
  });

  it("silences those rejections and nothing else, until removed", () => {
    const stop = ignoreSkippedViewTransitions();
    const skipped = rejection({ name: "AbortError", message: "Transition was skipped" });
    const other = rejection(new Error("boom"));
    window.dispatchEvent(skipped);
    window.dispatchEvent(other);
    expect(skipped.defaultPrevented).toBe(true);
    expect(other.defaultPrevented).toBe(false);
    stop();
    const later = rejection({ name: "AbortError", message: "Transition was skipped" });
    window.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });
});
