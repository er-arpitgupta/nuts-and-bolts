import { useEffect, useState } from "react";

/** Whole seconds until `until` (ms timestamp), ticking while it's in the future; 0 otherwise. */
export function useCountdown(until: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [until]);
  return until ? Math.max(Math.ceil((until - now) / 1000), 0) : 0;
}
