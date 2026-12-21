import { lazy, Suspense, useEffect, useState } from "react";

// Loaded once the page has settled; a failed download just skips the reminders for this visit.
const ReminderEffects = lazy(() =>
  import("./ReminderEffects").catch(() => ({ default: () => null }))
);

/**
 * Abandoned-cart reminder, mounted once in the root layout: at start-up, a cart untouched for
 * 24 hours gets a "Still thinking it over?" toast (once per visit), and signed-in customers also
 * get a notification once per cart change. It also runs the background reminders (subscription
 * deliveries, store credit). The logic loads after start-up, outside the initial bundle.
 */
export function CartReminder() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  return ready ? (
    <Suspense fallback={null}>
      <ReminderEffects />
    </Suspense>
  ) : null;
}
