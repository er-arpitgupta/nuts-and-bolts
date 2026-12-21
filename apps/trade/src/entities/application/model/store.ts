import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import type { TradeApplication } from "./types";

interface ApplicationState {
  applications: TradeApplication[];
  add(application: TradeApplication): void;
  update(applicationId: string, updater: (application: TradeApplication) => TradeApplication): void;
}

/** Trade-account applications: the mock backend's table, newest first. */
export const useApplicationStore = createPersistedStore<ApplicationState>(
  { name: "applications", partialize: ({ applications }) => ({ applications }) },
  (set) => ({
    applications: [],
    add: (application) => set((state) => ({ applications: [application, ...state.applications] })),
    update: (applicationId, updater) =>
      set((state) => ({
        applications: state.applications.map((application) =>
          application.id === applicationId
            ? { ...updater(application), updatedAt: new Date().toISOString() }
            : application
        ),
      })),
  })
);

export const useApplications = () => useApplicationStore((state) => state.applications);

export const useApplication = (applicationId: string | undefined) =>
  useApplicationStore(
    (state) => state.applications.find((application) => application.id === applicationId) ?? null
  );

/** Applications waiting for the operator's decision (admin navigation badge). */
export const usePendingApplicationCount = (enabled = true) =>
  useApplicationStore((state) =>
    enabled
      ? state.applications.filter((application) => application.status === "pending").length
      : 0
  );

export const getApplication = (applicationId: string) =>
  useApplicationStore
    .getState()
    .applications.find((application) => application.id === applicationId) ?? null;
