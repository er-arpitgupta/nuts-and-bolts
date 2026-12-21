import { useEffect, useState } from "react";

/**
 * The current time, captured on mount and refreshed every minute, so relative dates ("2 hours
 * ago", "due in 3 days") stay correct while render stays pure.
 */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** Relative time for a past moment that never reads as "in the future" (clock skew, new events). */
export const pastReference = (at: string, now: Date): number =>
  Math.max(now.getTime(), Date.parse(at));
