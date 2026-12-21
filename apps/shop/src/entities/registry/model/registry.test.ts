import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  EMPTY_REGISTRY_INPUT,
  REGISTRY_LIMITS,
  addRegistryItem,
  daysUntil,
  itemKey,
  parseEventDate,
  recordRegistryPurchase,
  registryPath,
  registryProgress,
  remainingOf,
  searchRegistries,
  setItemVariant,
  setWantedQuantity,
  validateRegistry,
} from "./registry";
import {
  findRegistry,
  useOwnedRegistries,
  useRegistries,
  useRegistry,
  useRegistryStore,
} from "./store";
import type { Registry, RegistryInput } from "./types";

const NOW = new Date(2026, 11, 17, 10, 30);

const registry = (fields: Partial<Registry>): Registry => ({
  id: "reg_1",
  ownerId: "cus_1",
  hosts: "Emma & James",
  title: "Our wedding",
  eventType: "wedding",
  eventDate: "2027-03-01",
  message: "",
  city: "Austin",
  privacy: "public",
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  items: [],
  ...fields,
});

const input = (fields: Partial<RegistryInput> = {}): RegistryInput => ({
  ...EMPTY_REGISTRY_INPUT,
  hosts: "Ana",
  title: "Baby shower",
  eventType: "baby",
  eventDate: "2027-01-10",
  ...fields,
});

describe("registry dates", () => {
  it("parses real calendar dates only", () => {
    expect(parseEventDate("2027-02-28")?.getDate()).toBe(28);
    expect(parseEventDate("2027-02-30")).toBeNull();
    expect(parseEventDate("27-02-01")).toBeNull();
  });

  it("counts whole days to the event", () => {
    expect(daysUntil("2026-12-17", NOW)).toBe(0);
    expect(daysUntil("2026-12-24", NOW)).toBe(7);
    expect(daysUntil("2026-12-10", NOW)).toBe(-7);
    expect(daysUntil("nope", NOW)).toBeNull();
  });
});

describe("validateRegistry", () => {
  it("accepts a complete registry", () => {
    expect(validateRegistry(input(), { now: NOW })).toEqual({});
  });

  it("requires a title, hosts and a valid future date", () => {
    expect(validateRegistry(input({ title: " ", hosts: "", eventDate: "" }), { now: NOW })).toEqual(
      {
        title: "validation.required",
        hosts: "validation.required",
        eventDate: "validation.required",
      }
    );
    expect(validateRegistry(input({ eventDate: "2027-13-01" }), { now: NOW }).eventDate).toBe(
      "validation.date"
    );
    expect(validateRegistry(input({ eventDate: "2026-12-01" }), { now: NOW }).eventDate).toBe(
      "validation.futureDate"
    );
    expect(validateRegistry(input({ eventDate: "2035-01-01" }), { now: NOW }).eventDate).toBe(
      "registry.form.dateTooFar"
    );
  });

  it("lets an existing registry keep a date that has passed", () => {
    expect(
      validateRegistry(input({ eventDate: "2026-12-01" }), { now: NOW, previousDate: "2026-12-01" })
    ).toEqual({});
  });

  it("limits the length of every text field and checks the occasion", () => {
    const long = (length: number) => "x".repeat(length + 1);
    expect(
      validateRegistry(
        input({
          title: long(REGISTRY_LIMITS.title),
          hosts: long(REGISTRY_LIMITS.hosts),
          message: long(REGISTRY_LIMITS.message),
          city: long(REGISTRY_LIMITS.city),
          eventType: "party" as RegistryInput["eventType"],
        }),
        { now: NOW }
      )
    ).toEqual({
      title: "validation.tooLong",
      hosts: "validation.tooLong",
      message: "validation.tooLong",
      city: "validation.tooLong",
      eventType: "validation.required",
    });
  });
});

describe("registry items", () => {
  it("adds gifts, merges repeats and caps quantities", () => {
    let items = addRegistryItem([], 12, null, 1, NOW);
    items = addRegistryItem(items, 12, null, 2, NOW);
    items = addRegistryItem(items, 47, "47:black:-", 50, NOW);
    expect(items).toEqual([
      {
        key: "12|",
        productId: 12,
        variantId: null,
        wanted: 3,
        purchased: 0,
        addedAt: NOW.toISOString(),
      },
      {
        key: "47|47:black:-",
        productId: 47,
        variantId: "47:black:-",
        wanted: REGISTRY_LIMITS.wanted,
        purchased: 0,
        addedAt: NOW.toISOString(),
      },
    ]);
  });

  it("stops at the item limit", () => {
    const full = Array.from(
      { length: REGISTRY_LIMITS.items },
      (_, index) => addRegistryItem([], index + 1, null, 1, NOW)[0]!
    );
    expect(addRegistryItem(full, 999, null, 1, NOW)).toHaveLength(REGISTRY_LIMITS.items);
  });

  it("never wants fewer units than guests already bought", () => {
    const items = [{ ...addRegistryItem([], 12, null, 4, NOW)[0]!, purchased: 3 }];
    expect(setWantedQuantity(items, "12|", 1)[0]!.wanted).toBe(3);
    expect(setWantedQuantity(items, "12|", 0)[0]!.wanted).toBe(3);
    expect(setWantedQuantity(items, "12|", 6)[0]!.wanted).toBe(6);
    expect(setWantedQuantity(items, "missing", 6)).toEqual(items);
  });

  it("records purchases up to the remaining quantity", () => {
    const items = addRegistryItem([], 12, null, 2, NOW);
    const first = recordRegistryPurchase(items, "12|", 1);
    expect(first.recorded).toBe(1);
    const second = recordRegistryPurchase(first.items, "12|", 5);
    expect(second.recorded).toBe(1);
    expect(remainingOf(second.items[0]!)).toBe(0);
    expect(recordRegistryPurchase(second.items, "12|").recorded).toBe(0);
    expect(recordRegistryPurchase(items, "nope").recorded).toBe(0);
  });

  it("switches variants and merges with an existing choice", () => {
    const items = [
      { ...addRegistryItem([], 85, "85:red:M", 2, NOW)[0]!, purchased: 1 },
      { ...addRegistryItem([], 85, "85:red:L", 1, NOW)[0]!, purchased: 1 },
    ];
    expect(setItemVariant(items, "85|85:red:M", "85:blue:M").map((item) => item.key)).toEqual([
      "85|85:blue:M",
      "85|85:red:L",
    ]);
    const merged = setItemVariant(items, "85|85:red:M", "85:red:L");
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ key: "85|85:red:L", wanted: 3, purchased: 2 });
    expect(setItemVariant(items, "85|85:red:M", "85:red:M")).toEqual(items);
    expect(setItemVariant(items, "missing", null)).toEqual(items);
  });

  it("summarises progress", () => {
    expect(registryProgress({ items: [] })).toEqual({
      wanted: 0,
      purchased: 0,
      remaining: 0,
      percent: 0,
    });
    const items = [
      { ...addRegistryItem([], 1, null, 3, NOW)[0]!, purchased: 1 },
      { ...addRegistryItem([], 2, null, 1, NOW)[0]!, purchased: 1 },
    ];
    expect(registryProgress({ items })).toEqual({
      wanted: 4,
      purchased: 2,
      remaining: 2,
      percent: 50,
    });
  });

  it("builds keys and share paths", () => {
    expect(itemKey(1, null)).toBe("1|");
    expect(registryPath("emma & james")).toBe("/registry/emma%20%26%20james");
  });
});

describe("searchRegistries", () => {
  const all = [
    registry({ id: "a", title: "Our wedding", eventDate: "2027-03-01" }),
    registry({
      id: "b",
      title: "Housewarming",
      hosts: "Liam",
      eventType: "housewarming",
      eventDate: "2027-01-05",
      city: "Québec",
    }),
    registry({ id: "c", title: "Secret", privacy: "private" }),
    registry({
      id: "d",
      title: "Last year's party",
      eventType: "birthday",
      eventDate: "2026-06-01",
    }),
  ];

  it("lists public registries, upcoming first and past ones last", () => {
    expect(searchRegistries(all, "", { now: NOW }).map((item) => item.id)).toEqual(["b", "a", "d"]);
  });

  it("matches every word in names, cities and translated occasions, ignoring accents", () => {
    expect(searchRegistries(all, "liam quebec", { now: NOW }).map((item) => item.id)).toEqual([
      "b",
    ]);
    expect(
      searchRegistries(all, "boda", {
        now: NOW,
        eventLabel: (type) => (type === "wedding" ? "Boda" : type),
      }).map((item) => item.id)
    ).toEqual(["a"]);
    expect(searchRegistries(all, "secret", { now: NOW })).toEqual([]);
  });

  it("filters by occasion", () => {
    expect(
      searchRegistries(all, "", { now: NOW, eventType: "birthday" }).map((item) => item.id)
    ).toEqual(["d"]);
  });
});

describe("registry store", () => {
  it("creates, edits and removes registries and their gifts", () => {
    const store = useRegistryStore.getState();
    const created = store.create("cus_1", input({ title: "  Baby shower  " }));
    expect(created.title).toBe("Baby shower");
    expect(findRegistry(created.id)?.ownerId).toBe("cus_1");

    useRegistryStore.getState().update(created.id, { city: " Austin " });
    useRegistryStore.getState().addItem(created.id, 12, null, 2);
    useRegistryStore.getState().addItem(created.id, 85, "85:red:M");
    useRegistryStore.getState().setWanted(created.id, "12|", 3);
    useRegistryStore.getState().setVariant(created.id, "85|85:red:M", "85:red:L");
    expect(useRegistryStore.getState().recordPurchase(created.id, "12|", 2)).toBe(2);
    expect(useRegistryStore.getState().recordPurchase("missing", "12|")).toBe(0);
    useRegistryStore.getState().removeItem(created.id, "85|85:red:L");

    const saved = findRegistry(created.id)!;
    expect(saved.city).toBe("Austin");
    expect(saved.items).toEqual([expect.objectContaining({ key: "12|", wanted: 3, purchased: 2 })]);

    const { result } = renderHook(() => ({
      one: useRegistry(created.id),
      mine: useOwnedRegistries("cus_1"),
      none: useOwnedRegistries(null),
      all: useRegistries(),
    }));
    expect(result.current.one?.id).toBe(created.id);
    expect(result.current.mine).toHaveLength(1);
    expect(result.current.none).toEqual([]);
    expect(result.current.all).toHaveLength(1);

    useRegistryStore.getState().remove(created.id);
    expect(findRegistry(created.id)).toBeNull();
    useRegistryStore.getState().replaceAll([registry({})]);
    expect(useRegistryStore.getState().registries).toHaveLength(1);
  });
});
