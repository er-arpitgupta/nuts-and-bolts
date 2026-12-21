import type { MessageKey } from "@nb/platform/i18n";
import {
  REGISTRY_EVENTS,
  type Registry,
  type RegistryEvent,
  type RegistryInput,
  type RegistryItem,
} from "./types";

export const REGISTRY_LIMITS = {
  title: 80,
  hosts: 80,
  message: 500,
  city: 60,
  /** Most units of one gift. */
  wanted: 20,
  /** Most gifts on one registry. */
  items: 100,
  /** Furthest event date from today, in days. */
  horizonDays: 3 * 366,
} as const;

const DAY = 86_400_000;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A YYYY-MM-DD value as a local calendar date, or null when it isn't a real date. */
export function parseEventDate(value: string): Date | null {
  const match = DATE.exec(value.trim());
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : null;
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Whole days from `now` (today) to the event; negative once it has passed. */
export function daysUntil(eventDate: string, now: Date = new Date()): number | null {
  const date = parseEventDate(eventDate);
  if (!date) return null;
  return Math.round((date.getTime() - startOfDay(now).getTime()) / DAY);
}

export type RegistryErrors = Partial<Record<keyof RegistryInput, MessageKey>>;

/**
 * Field errors (i18n keys) for the create / edit form; empty when valid. A new event date must be
 * today or later (and within three years); an existing registry may keep its original date.
 */
export function validateRegistry(
  input: RegistryInput,
  { now = new Date(), previousDate }: { now?: Date; previousDate?: string } = {}
): RegistryErrors {
  const errors: RegistryErrors = {};
  const title = input.title.trim();
  if (!title) errors.title = "validation.required";
  else if (title.length > REGISTRY_LIMITS.title) errors.title = "validation.tooLong";
  const hosts = input.hosts.trim();
  if (!hosts) errors.hosts = "validation.required";
  else if (hosts.length > REGISTRY_LIMITS.hosts) errors.hosts = "validation.tooLong";
  if (!REGISTRY_EVENTS.includes(input.eventType)) errors.eventType = "validation.required";
  if (!input.eventDate.trim()) errors.eventDate = "validation.required";
  else if (input.eventDate !== previousDate) {
    const days = daysUntil(input.eventDate, now);
    if (days === null) errors.eventDate = "validation.date";
    else if (days < 0) errors.eventDate = "validation.futureDate";
    else if (days > REGISTRY_LIMITS.horizonDays) errors.eventDate = "registry.form.dateTooFar";
  }
  if (input.message.trim().length > REGISTRY_LIMITS.message) errors.message = "validation.tooLong";
  if (input.city.trim().length > REGISTRY_LIMITS.city) errors.city = "validation.tooLong";
  return errors;
}

export const itemKey = (productId: number, variantId: string | null) =>
  `${productId}|${variantId ?? ""}`;

const clampWanted = (value: number) =>
  Math.min(Math.max(Math.floor(Number(value) || 0), 1), REGISTRY_LIMITS.wanted);

/** Adds a gift (or more units of one already on the list). */
export function addRegistryItem(
  items: readonly RegistryItem[],
  productId: number,
  variantId: string | null,
  wanted = 1,
  now: Date = new Date()
): RegistryItem[] {
  const key = itemKey(productId, variantId);
  const existing = items.find((item) => item.key === key);
  if (existing)
    return items.map((item) =>
      item.key === key ? { ...item, wanted: clampWanted(item.wanted + wanted) } : item
    );
  if (items.length >= REGISTRY_LIMITS.items) return [...items];
  return [
    ...items,
    {
      key,
      productId,
      variantId,
      wanted: clampWanted(wanted),
      purchased: 0,
      addedAt: now.toISOString(),
    },
  ];
}

/** Changes how many units the hosts want (never below what guests already bought, at least 1). */
export function setWantedQuantity(
  items: readonly RegistryItem[],
  key: string,
  wanted: number
): RegistryItem[] {
  return items.map((item) =>
    item.key === key ? { ...item, wanted: Math.max(clampWanted(wanted), item.purchased) } : item
  );
}

/** Switches a gift to another colour / size, merging with that choice if it is already listed. */
export function setItemVariant(
  items: readonly RegistryItem[],
  key: string,
  variantId: string | null
): RegistryItem[] {
  const item = items.find((candidate) => candidate.key === key);
  if (!item) return [...items];
  const nextKey = itemKey(item.productId, variantId);
  if (nextKey === key) return [...items];
  const target = items.find((candidate) => candidate.key === nextKey);
  if (target)
    return items
      .filter((candidate) => candidate.key !== key)
      .map((candidate) =>
        candidate.key === nextKey
          ? {
              ...candidate,
              wanted: clampWanted(candidate.wanted + item.wanted),
              purchased: Math.min(
                candidate.purchased + item.purchased,
                clampWanted(candidate.wanted + item.wanted)
              ),
            }
          : candidate
      );
  return items.map((candidate) =>
    candidate.key === key ? { ...candidate, key: nextKey, variantId } : candidate
  );
}

export const removeRegistryItem = (items: readonly RegistryItem[], key: string) =>
  items.filter((item) => item.key !== key);

export const remainingOf = (item: Pick<RegistryItem, "wanted" | "purchased">) =>
  Math.max(item.wanted - item.purchased, 0);

/** Marks units as bought by a guest; returns the updated items and how many were recorded. */
export function recordRegistryPurchase(
  items: readonly RegistryItem[],
  key: string,
  quantity = 1
): { items: RegistryItem[]; recorded: number } {
  const item = items.find((candidate) => candidate.key === key);
  if (!item) return { items: [...items], recorded: 0 };
  const recorded = Math.min(Math.max(Math.floor(quantity), 0), remainingOf(item));
  return {
    items: items.map((candidate) =>
      candidate.key === key
        ? { ...candidate, purchased: candidate.purchased + recorded }
        : candidate
    ),
    recorded,
  };
}

/** Totals for the progress bar ("12 of 20 gifts bought"). */
export function registryProgress(registry: Pick<Registry, "items">) {
  const wanted = registry.items.reduce((sum, item) => sum + item.wanted, 0);
  const purchased = registry.items.reduce(
    (sum, item) => sum + Math.min(item.purchased, item.wanted),
    0
  );
  return {
    wanted,
    purchased,
    remaining: Math.max(wanted - purchased, 0),
    percent: wanted ? Math.round((purchased / wanted) * 100) : 0,
  };
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Public registries matching every word of `query` (title, hosts, city or occasion) and the
 * occasion filter. Upcoming events come first (soonest first), past ones last.
 */
export function searchRegistries(
  registries: readonly Registry[],
  query: string,
  {
    eventType = "",
    eventLabel = (type: RegistryEvent) => type,
    now = new Date(),
  }: {
    eventType?: string;
    eventLabel?: (type: RegistryEvent) => string;
    now?: Date;
  } = {}
): Registry[] {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const today = startOfDay(now).getTime();
  const time = (registry: Registry) => parseEventDate(registry.eventDate)?.getTime() ?? 0;
  return registries
    .filter((registry) => registry.privacy === "public")
    .filter((registry) => !eventType || registry.eventType === eventType)
    .filter((registry) => {
      if (!terms.length) return true;
      const text = normalize(
        [
          registry.title,
          registry.hosts,
          registry.city,
          registry.eventType,
          eventLabel(registry.eventType),
        ].join(" ")
      );
      return terms.every((term) => text.includes(term));
    })
    .sort((a, b) => {
      const pastA = time(a) < today;
      const pastB = time(b) < today;
      if (pastA !== pastB) return pastA ? 1 : -1;
      return pastA ? time(b) - time(a) : time(a) - time(b);
    });
}

export const registryPath = (id: string) => `/registry/${encodeURIComponent(id)}`;

export const EMPTY_REGISTRY_INPUT: RegistryInput = {
  hosts: "",
  title: "",
  eventType: "wedding",
  eventDate: "",
  message: "",
  city: "",
  privacy: "public",
};
