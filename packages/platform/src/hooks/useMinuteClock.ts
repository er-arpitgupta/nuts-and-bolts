import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 15_000);
  return () => clearInterval(timer);
};
const getSnapshot = () => Math.floor(Date.now() / MINUTE) * MINUTE;

/**
 * The current time (ms), rounded down to the minute and refreshed while mounted. The value only
 * changes between renders, so components can show time-dependent state ("Open now", "expires in")
 * without calling Date.now() during render.
 */
export const useMinuteClock = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
