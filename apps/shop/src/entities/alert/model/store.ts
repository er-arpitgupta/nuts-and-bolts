import { useShallow } from "zustand/react/shallow";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import {
  alertsOf,
  createAlert,
  markTriggered,
  pendingAlertFor,
  upsertAlert,
  type AlertTarget,
} from "./alerts";
import type { AlertInput, AlertOwner, ProductAlert } from "./types";

interface AlertState {
  alerts: ProductAlert[];
  /** Creates an alert (replacing the owner's waiting one for the same product and variant). */
  add(input: AlertInput): ProductAlert;
  remove(id: string): void;
  markTriggered(ids: readonly string[], at?: string): void;
  replaceAll(alerts: ProductAlert[]): void;
}

/** Back-in-stock and price-drop alerts of everyone who used this device. */
export const useAlertStore = createPersistedStore<AlertState>(
  { name: "alerts", partialize: ({ alerts }) => ({ alerts }) },
  (set) => ({
    alerts: [],
    add(input) {
      const alert = createAlert(input);
      set((state) => ({ alerts: upsertAlert(state.alerts, alert) }));
      return alert;
    },
    remove: (id) => set((state) => ({ alerts: state.alerts.filter((alert) => alert.id !== id) })),
    markTriggered: (ids, at = new Date().toISOString()) =>
      set((state) => ({ alerts: markTriggered(state.alerts, ids, at) })),
    replaceAll: (alerts) => set({ alerts }),
  })
);

/** The owner's alerts, waiting ones first (reactive). */
export const useAlertsOf = (owner: AlertOwner) =>
  useAlertStore(useShallow((state) => alertsOf(state.alerts, owner)));

/** The owner's waiting alert for a product (and variant), or null (reactive). */
export const usePendingAlert = (target: AlertTarget, owner: AlertOwner) =>
  useAlertStore((state) => pendingAlertFor(state.alerts, target, owner));
