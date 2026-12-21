const DAY_MS = 24 * 60 * 60 * 1000;

export const addDays = (date: Date | string, days: number): Date =>
  new Date(new Date(date).getTime() + days * DAY_MS);

export const daysBetween = (from: Date | string, to: Date | string): number =>
  Math.floor((new Date(to).getTime() - new Date(from).getTime()) / DAY_MS);

/** "2026-12" for grouping by month. */
export const monthKey = (date: Date | string): string => {
  const value = new Date(date);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`;
};

/** The last `count` month keys ending with the month of `now`, oldest first. */
export function lastMonths(count: number, now: Date = new Date()): string[] {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    return monthKey(date);
  });
}

/** ISO date (yyyy-mm-dd) in local time, for <input type="date">. */
export const toDateInputValue = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Adds business days (skips Saturday and Sunday). */
export function addBusinessDays(date: Date | string, days: number): Date {
  const result = new Date(date);
  let remaining = days;
  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) remaining -= 1;
  }
  return result;
}
