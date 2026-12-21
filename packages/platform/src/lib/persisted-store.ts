import { create, type StateCreator, type StoreApi, type UseBoundStore } from "zustand";
import { createJSONStorage, persist, type PersistOptions } from "zustand/middleware";

import { STORAGE_PREFIX } from "../config/env";

/** Every persisted key starts with the app's prefix (VITE_STORAGE_PREFIX), e.g. "nb:". */
export { STORAGE_PREFIX };

/** localStorage that never throws (private mode, quota exceeded, storage disabled). */
export const safeStorage = {
  getItem(name: string): string | null {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem(name: string, value: string): void {
    try {
      window.localStorage.setItem(name, value);
    } catch (error) {
      console.warn(`[storage] could not persist "${name}"`, error);
    }
  },
  removeItem(name: string): void {
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

/** Reads and parses a raw (non-store) value, e.g. legacy keys during migration. */
export function readJson<T>(key: string): T | null {
  const raw = safeStorage.getItem(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

const resetters = new Set<() => void>();

/** Test helper: restores every persisted store to its initial state. */
export function resetPersistedStores(): void {
  resetters.forEach((reset) => reset());
}

interface PersistedStoreOptions<T> {
  /** Key without prefix, e.g. "cart" → localStorage "nb:cart". */
  name: string;
  version?: number;
  /** Only these fields are written to storage (defaults to all non-function fields). */
  partialize?: (state: T) => Partial<T>;
  migrate?: PersistOptions<T, Partial<T>>["migrate"];
}

/**
 * A Zustand store saved to localStorage and kept in sync across tabs (the `storage` event
 * re-hydrates it). localStorage is synchronous, so the store is hydrated before the first render.
 */
export function createPersistedStore<T extends object>(
  options: PersistedStoreOptions<T>,
  initializer: StateCreator<T, [["zustand/persist", unknown]], []>
): UseBoundStore<StoreApi<T>> {
  const key = `${STORAGE_PREFIX}${options.name}`;
  const store = create<T>()(
    persist(initializer, {
      name: key,
      version: options.version ?? 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: options.partialize,
      migrate: options.migrate,
    })
  );

  const initialState = store.getInitialState();
  resetters.add(() => {
    store.setState(initialState, true);
    safeStorage.removeItem(key);
  });

  if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
      if (event.key === key || event.key === null) void store.persist.rehydrate();
    });
  }
  return store;
}
