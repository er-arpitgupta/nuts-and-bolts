/** Whether a rejection is a view transition skipped by a newer navigation (expected, harmless). */
export function isSkippedViewTransition(reason: unknown): boolean {
  const error = reason as { name?: unknown; message?: unknown } | null | undefined;
  return (
    error?.name === "AbortError" &&
    typeof error.message === "string" &&
    /transition/i.test(error.message)
  );
}

/**
 * Navigating again while a view transition (card image → product page) is still animating skips
 * it, and the browser rejects the transition's promises with "Transition was skipped". Nothing is
 * wrong, so those rejections are not reported as errors. Returns a function that removes the
 * listener.
 */
export function ignoreSkippedViewTransitions(target: Window = window): () => void {
  const onRejection = (event: Event) => {
    if (isSkippedViewTransition((event as PromiseRejectionEvent).reason)) event.preventDefault();
  };
  target.addEventListener("unhandledrejection", onRejection);
  return () => target.removeEventListener("unhandledrejection", onRejection);
}
