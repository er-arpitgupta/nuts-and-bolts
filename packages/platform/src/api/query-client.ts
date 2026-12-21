import { QueryClient } from "@tanstack/react-query";

/**
 * One QueryClient for remote data (the product catalogue). Local business data (cart, orders,
 * quotes…) lives in persisted Zustand stores that stand in for a backend.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 60 * 1000,
      gcTime: 60 * 60 * 1000,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      refetchOnWindowFocus: false,
    },
  },
});

/** Fetches JSON with a timeout that also honours the caller's AbortSignal. */
export async function fetchJson<T>(
  url: string,
  { signal, timeoutMs = 15000 }: { signal?: AbortSignal; timeoutMs?: number } = {}
): Promise<T> {
  const timeout = AbortSignal.timeout?.(timeoutMs);
  const combined =
    signal && timeout && "any" in AbortSignal
      ? AbortSignal.any([signal, timeout])
      : (signal ?? timeout);
  const response = await fetch(url, { signal: combined, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Request failed (${response.status}) for ${url}`);
  return (await response.json()) as T;
}
