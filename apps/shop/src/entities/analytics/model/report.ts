import { toDateInputValue } from "@nb/platform/lib/date";
import {
  EXPERIMENTS,
  type AnalyticsEvent,
  type AnalyticsEventName,
  type ExperimentId,
} from "./analytics";

/** Aggregations of the local event log for the back-office analytics page. */

const DAY = 86_400_000;

/** Shopping funnel steps, in order. */
const FUNNEL_STEPS = [
  "view_item",
  "add_to_cart",
  "begin_checkout",
  "purchase",
] as const satisfies readonly AnalyticsEventName[];
type FunnelStep = (typeof FUNNEL_STEPS)[number];

/** Demo events written by the seed carry `synthetic: true`. */
export const isSynthetic = (event: Pick<AnalyticsEvent, "props">) => event.props.synthetic === true;

const startOfDay = (time: number) => {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};

/** Events of the last `days` calendar days (today included), optionally without demo data. */
export function recentEvents(
  events: readonly AnalyticsEvent[],
  days: number,
  now: number,
  { includeSynthetic = true }: { includeSynthetic?: boolean } = {}
): AnalyticsEvent[] {
  const from = startOfDay(now) - (days - 1) * DAY;
  return events.filter(
    (event) => Date.parse(event.at) >= from && (includeSynthetic || !isSynthetic(event))
  );
}

export const uniqueVisitors = (events: readonly AnalyticsEvent[]) =>
  new Set(events.map((event) => event.visitorId)).size;

/** Number of events per name, most frequent first. */
export function countByName(
  events: readonly AnalyticsEvent[]
): Array<{ name: AnalyticsEventName; count: number }> {
  const counts = new Map<AnalyticsEventName, number>();
  for (const event of events) counts.set(event.name, (counts.get(event.name) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Events per calendar day (oldest first), optionally of some event names only. */
export function dailyCounts(
  events: readonly AnalyticsEvent[],
  days: number,
  now: number,
  names?: readonly AnalyticsEventName[]
): Array<{ day: string; date: Date; count: number }> {
  const series = Array.from({ length: days }, (_, index) => {
    const date = new Date(startOfDay(now) - (days - 1 - index) * DAY);
    return { day: toDateInputValue(date), date, count: 0 };
  });
  const byDay = new Map(series.map((entry) => [entry.day, entry]));
  for (const event of events) {
    if (names && !names.includes(event.name)) continue;
    const entry = byDay.get(toDateInputValue(new Date(event.at)));
    if (entry) entry.count += 1;
  }
  return series;
}

interface FunnelRow {
  step: FunnelStep;
  /** Visitors who reached this step and every step before it. */
  visitors: number;
  /** Share of the previous step (1 for the first step). */
  stepRate: number;
  /** Share of the first step. */
  overallRate: number;
}

/** view_item → add_to_cart → begin_checkout → purchase, by unique visitor. */
export function funnel(events: readonly AnalyticsEvent[]): FunnelRow[] {
  const byStep = new Map<FunnelStep, Set<string>>(FUNNEL_STEPS.map((step) => [step, new Set()]));
  for (const event of events) byStep.get(event.name as FunnelStep)?.add(event.visitorId);
  let reached: Set<string> | null = null;
  const rows: FunnelRow[] = [];
  for (const step of FUNNEL_STEPS) {
    const visitors: Set<string> = reached
      ? new Set([...byStep.get(step)!].filter((visitor) => reached!.has(visitor)))
      : byStep.get(step)!;
    const previous = rows.at(-1)?.visitors;
    const first = rows[0]?.visitors ?? visitors.size;
    rows.push({
      step,
      visitors: visitors.size,
      stepRate: previous === undefined ? 1 : previous ? visitors.size / previous : 0,
      overallRate: first ? visitors.size / first : 0,
    });
    reached = visitors;
  }
  return rows;
}

const searchTerm = (event: AnalyticsEvent) => {
  const value = event.props.query ?? event.props.q ?? event.props.term;
  return typeof value === "string" ? value.trim().toLowerCase() : "";
};

/** Most searched terms (case-insensitive). */
export function topSearches(
  events: readonly AnalyticsEvent[],
  limit = 8
): Array<{ term: string; count: number }> {
  const counts = new Map<string, number>();
  for (const event of events) {
    if (event.name !== "search") continue;
    const term = searchTerm(event);
    if (term) counts.set(term, (counts.get(term) ?? 0) + 1);
  }
  return [...counts]
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count || a.term.localeCompare(b.term))
    .slice(0, limit);
}

interface VariantResult {
  variant: string;
  /** Visitors who saw this variant. */
  exposures: number;
  /** Of those, visitors who purchased after their first exposure. */
  conversions: number;
  rate: number;
}

interface ExperimentResult {
  id: ExperimentId;
  variants: VariantResult[];
  /** Relative difference of the second variant's rate against the first (control). */
  uplift: number | null;
}

/** Exposures and conversions per variant of every experiment. */
export function experimentResults(events: readonly AnalyticsEvent[]): ExperimentResult[] {
  const purchases = new Map<string, number[]>();
  for (const event of events) {
    if (event.name !== "purchase") continue;
    const list = purchases.get(event.visitorId) ?? [];
    list.push(Date.parse(event.at));
    purchases.set(event.visitorId, list);
  }
  return (Object.keys(EXPERIMENTS) as ExperimentId[]).map((id) => {
    const exposed = new Map<string, { variant: string; at: number }>();
    for (const event of events) {
      if (event.name !== "experiment_exposure" || event.props.experiment !== id) continue;
      const at = Date.parse(event.at);
      const current = exposed.get(event.visitorId);
      if (!current || at < current.at)
        exposed.set(event.visitorId, { variant: String(event.props.variant), at });
    }
    const variants = EXPERIMENTS[id].map((variant) => {
      const visitors = [...exposed].filter(([, exposure]) => exposure.variant === variant);
      const conversions = visitors.filter(([visitor, exposure]) =>
        (purchases.get(visitor) ?? []).some((time) => time >= exposure.at)
      ).length;
      return {
        variant,
        exposures: visitors.length,
        conversions,
        rate: visitors.length ? conversions / visitors.length : 0,
      };
    });
    const [control, challenger] = variants;
    return {
      id,
      variants,
      uplift:
        control && challenger && control.rate > 0
          ? (challenger.rate - control.rate) / control.rate
          : null,
    };
  });
}

/** Visitors who purchased ÷ visitors. */
export function conversionRate(events: readonly AnalyticsEvent[]): number {
  const visitors = uniqueVisitors(events);
  if (!visitors) return 0;
  const buyers = new Set(
    events.filter((event) => event.name === "purchase").map((event) => event.visitorId)
  ).size;
  return buyers / visitors;
}
