import { useState } from "react";

/**
 * Shows a choice immediately while the URL update that applies it is still rendering (router
 * navigations are transitions). The pending value is dropped as soon as `value` changes.
 */
export function usePendingValue<T>(value: T) {
  const [pending, setPending] = useState<{ value: T } | null>(null);
  const [previous, setPrevious] = useState(value);
  if (!Object.is(value, previous)) {
    setPrevious(value);
    setPending(null);
  }
  return [pending ? pending.value : value, (next: T) => setPending({ value: next })] as const;
}
