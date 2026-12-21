import { useShallow } from "zustand/react/shallow";
import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import {
  addRegistryItem,
  recordRegistryPurchase,
  removeRegistryItem,
  setItemVariant,
  setWantedQuantity,
} from "./registry";
import type { Registry, RegistryInput, RegistryItem } from "./types";

const trimmed = (input: Partial<RegistryInput>): Partial<RegistryInput> =>
  Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      typeof value === "string" ? value.trim() : value,
    ])
  );

interface RegistryState {
  registries: Registry[];
  replaceAll(registries: Registry[]): void;
  create(ownerId: string, input: RegistryInput): Registry;
  update(id: string, input: Partial<RegistryInput>): void;
  remove(id: string): void;
  addItem(id: string, productId: number, variantId: string | null, wanted?: number): void;
  setWanted(id: string, key: string, wanted: number): void;
  setVariant(id: string, key: string, variantId: string | null): void;
  removeItem(id: string, key: string): void;
  /** A guest buys a gift: returns how many units were marked as purchased. */
  recordPurchase(id: string, key: string, quantity?: number): number;
}

/** Gift registries of every customer (a stand-in for the registry service). */
export const useRegistryStore = createPersistedStore<RegistryState>(
  { name: "registries", partialize: ({ registries }) => ({ registries }) },
  (set, get) => {
    const change = (id: string, updater: (items: RegistryItem[]) => RegistryItem[]) =>
      set((state) => ({
        registries: state.registries.map((registry) =>
          registry.id === id
            ? { ...registry, items: updater(registry.items), updatedAt: new Date().toISOString() }
            : registry
        ),
      }));
    return {
      registries: [],
      replaceAll: (registries) => set({ registries }),
      create: (ownerId, input) => {
        const now = new Date().toISOString();
        const registry: Registry = {
          ...(trimmed(input) as RegistryInput),
          id: createId("reg"),
          ownerId,
          createdAt: now,
          updatedAt: now,
          items: [],
        };
        set((state) => ({ registries: [registry, ...state.registries] }));
        return registry;
      },
      update: (id, input) =>
        set((state) => ({
          registries: state.registries.map((registry) =>
            registry.id === id
              ? { ...registry, ...trimmed(input), updatedAt: new Date().toISOString() }
              : registry
          ),
        })),
      remove: (id) =>
        set((state) => ({ registries: state.registries.filter((registry) => registry.id !== id) })),
      addItem: (id, productId, variantId, wanted = 1) =>
        change(id, (items) => addRegistryItem(items, productId, variantId, wanted)),
      setWanted: (id, key, wanted) => change(id, (items) => setWantedQuantity(items, key, wanted)),
      setVariant: (id, key, variantId) =>
        change(id, (items) => setItemVariant(items, key, variantId)),
      removeItem: (id, key) => change(id, (items) => removeRegistryItem(items, key)),
      recordPurchase: (id, key, quantity = 1) => {
        const registry = get().registries.find((candidate) => candidate.id === id);
        if (!registry) return 0;
        const result = recordRegistryPurchase(registry.items, key, quantity);
        if (result.recorded) change(id, () => result.items);
        return result.recorded;
      },
    };
  }
);

export const findRegistry = (id: string | undefined) =>
  useRegistryStore.getState().registries.find((registry) => registry.id === id) ?? null;

/** One registry by id (reactive), or null. */
export const useRegistry = (id: string | undefined) =>
  useRegistryStore((state) => state.registries.find((registry) => registry.id === id) ?? null);

/** The registries a customer hosts, newest first (reactive). */
export const useOwnedRegistries = (ownerId: string | null | undefined) =>
  useRegistryStore(
    useShallow((state) =>
      ownerId ? state.registries.filter((registry) => registry.ownerId === ownerId) : []
    )
  );

/** Every registry (reactive); filter with `searchRegistries` for the public search. */
export const useRegistries = () => useRegistryStore((state) => state.registries);
