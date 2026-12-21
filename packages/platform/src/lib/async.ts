/**
 * Simulated network latency for the mock backend, so loading states are exercised the way they
 * would be against a real API. Disabled in unit tests.
 */
export function simulateLatency(ms = 350): Promise<void> {
  if (import.meta.env.MODE === "test") return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type Result<E extends string = string> = { ok: true } | { ok: false; error: E };
