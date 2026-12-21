type DayKind = "today" | "yesterday" | "date";

export interface DayGroup<T> {
  /** Local calendar day, "yyyy-mm-dd". */
  key: string;
  kind: DayKind;
  /** Midnight (local time) of the day. */
  date: Date;
  items: T[];
}

const pad = (value: number) => String(value).padStart(2, "0");

const localDayKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/**
 * Groups items by the local calendar day of `createdAt` (Today / Yesterday / a date), keeping the
 * input order inside each group and ordering groups by their first item.
 */
export function groupByDay<T extends { createdAt: string }>(
  items: readonly T[],
  now: Date
): Array<DayGroup<T>> {
  const today = localDayKey(now);
  const yesterdayDate = startOfDay(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = localDayKey(yesterdayDate);

  const groups = new Map<string, DayGroup<T>>();
  for (const item of items) {
    const created = new Date(item.createdAt);
    if (Number.isNaN(created.getTime())) continue;
    const key = localDayKey(created);
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        kind: key === today ? "today" : key === yesterday ? "yesterday" : "date",
        date: startOfDay(created),
        items: [],
      };
      groups.set(key, group);
    }
    group.items.push(item);
  }
  return [...groups.values()];
}

export const NOTIFICATION_FILTERS = ["all", "unread"] as const;
export type NotificationFilter = (typeof NOTIFICATION_FILTERS)[number];

/** Newest first, optionally only unread ones. */
export function filterNotifications<T extends { createdAt: string; readAt: string | null }>(
  items: readonly T[],
  filter: NotificationFilter
): T[] {
  return items
    .filter((item) => filter === "all" || !item.readAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
