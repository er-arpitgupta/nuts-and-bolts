import type { Branch } from "./branches";

/** Current time for components that need a stable "now" (pass as a lazy useState initializer). */
export const currentTime = () => Date.now();

/** Weekdays starting on Monday (0 = Sunday, as in Date#getDay). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** "07:00-17:00" → two dates on an arbitrary day, for locale time formatting. */
function parseHours(hours: string | null | undefined): { open: Date; close: Date } | null {
  const match = /^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/.exec(hours ?? "");
  if (!match) return null;
  const [, oh, om, ch, cm] = match.map(Number) as [number, number, number, number, number];
  return { open: new Date(2024, 0, 1, oh, om), close: new Date(2024, 0, 1, ch, cm) };
}

/** Localised "7:00 AM – 5:00 PM" (or null when closed). */
export function formatHours(hours: string | null | undefined, locale: string): string | null {
  const range = parseHours(hours);
  if (!range) return null;
  const format = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
  return format.formatRange(range.open, range.close);
}

/** Localised weekday name; 0 = Sunday. 7 January 2024 was a Sunday. */
export const weekdayName = (day: number, locale: string) =>
  new Intl.DateTimeFormat(locale, { weekday: "long" }).format(new Date(2024, 0, 7 + day));

export function regionName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export const mapsUrl = (branch: Pick<Branch, "lat" | "lng">) =>
  `https://www.google.com/maps/search/?api=1&query=${branch.lat},${branch.lng}`;
