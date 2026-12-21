import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

/** One shared one-second ticker for every countdown on the page. */
function subscribe(onTick: () => void) {
  listeners.add(onTick);
  timer ??= setInterval(() => listeners.forEach((listener) => listener()), 1000);
  return () => {
    listeners.delete(onTick);
    if (!listeners.size && timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

const getSnapshot = () => Math.floor(Date.now() / 1000) * 1000;

/**
 * The current time (ms) rounded down to the second and refreshed every second while mounted, so
 * countdowns can render the time left without calling Date.now() during render.
 */
export const useSecondClock = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
