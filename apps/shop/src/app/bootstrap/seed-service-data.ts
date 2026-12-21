import { toDateInputValue } from "@nb/platform/lib/date";
import {
  EXPERIMENTS,
  MAX_EVENTS,
  useAnalyticsStore,
  variantFor,
  type AnalyticsEvent,
  type AnalyticsEventName,
  type AnalyticsProps,
  type ExperimentId,
} from "@/entities/analytics";
import { CONSENT_POLICY_VERSION, type ConsentRecord } from "@/entities/consent";
import { useConsentLogStore } from "@/entities/consent/model/log";
import { addRegistryItem, useRegistryStore, type Registry } from "@/entities/registry";
import type { SeedContext } from "./seed";

const DAY = 86_400_000;
const MINUTE = 60_000;

/** Small seeded random generator, so the demo data looks the same on every seed. */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Emma's public wedding registry, about ten weeks away, with some gifts already bought. */
export function demoRegistry({ now, customers }: SeedContext): Registry {
  const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * DAY);
  const gifts: Array<[productId: number, wanted: number, purchased: number]> = [
    [12, 1, 0],
    [13, 2, 1],
    [47, 2, 2],
    [45, 1, 0],
    [46, 3, 1],
    [44, 1, 1],
    [8, 1, 0],
  ];
  const items = gifts.reduce(
    (list, [productId, wanted]) => addRegistryItem(list, productId, null, wanted, at(28)),
    [] as Registry["items"]
  );
  return {
    id: "emma-and-james",
    ownerId: customers.emma.id,
    hosts: "Emma Wilson & James Carter",
    title: "Emma & James's wedding",
    eventType: "wedding",
    eventDate: toDateInputValue(new Date(now.getTime() + 74 * DAY)),
    message:
      "Thank you for celebrating with us! We're setting up our first home together in Austin, so anything cosy for the living room would mean the world to us.",
    city: "Austin, TX",
    privacy: "public",
    createdAt: at(30).toISOString(),
    updatedAt: at(2).toISOString(),
    items: items.map((item, index) => ({ ...item, purchased: gifts[index]![2] })),
  };
}

const SEARCHES = [
  "sneakers",
  "iphone",
  "perfume",
  "watch",
  "sofa",
  "dress",
  "lipstick",
  "headphones",
  "sunglasses",
  "laptop",
];
const VIEWED = [100, 124, 85, 172, 6, 94, 12, 163, 1, 159, 78, 186, 90];
const PAGES = ["/", "/products", "/deals", "/new", "/category/beauty", "/blog", "/help", "/stores"];

/** Purchase chance after starting checkout, per experiment variant (the demo's "winning" variants). */
const VARIANT_LIFT: Partial<Record<string, number>> = { deals: 1.15, sticky: 1.2, on: 1.25 };

/**
 * Clearly labelled synthetic traffic for the last 14 days (`synthetic: true`, visitor ids
 * "synthetic-…"): page views, product views, searches, carts, checkouts, purchases and experiment
 * exposures for both variants, so the back-office analytics are meaningful in the demo.
 */
export function syntheticEvents(now: Date, visitors = 36, days = 14): AnalyticsEvent[] {
  const next = random(20261217);
  const pick = <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!;
  const events: AnalyticsEvent[] = [];
  const end = now.getTime() - 5 * MINUTE;
  for (let index = 1; index <= visitors; index += 1) {
    const visitorId = `synthetic-${String(index).padStart(2, "0")}`;
    let time = end - Math.floor(next() * days * DAY) - 90 * MINUTE;
    const push = (name: AnalyticsEventName, props: AnalyticsProps = {}) => {
      time = Math.min(time + Math.floor((1 + next() * 4) * MINUTE), end);
      events.push({
        name,
        at: new Date(time).toISOString(),
        visitorId,
        props: { ...props, synthetic: true },
      });
    };
    const variants = (Object.keys(EXPERIMENTS) as ExperimentId[]).map((id) =>
      variantFor(id, visitorId)
    );
    const lift = variants.reduce((total, variant) => total * (VARIANT_LIFT[variant] ?? 1), 1);

    push("page_view", { path: pick(PAGES) });
    variants.forEach((variant, position) =>
      push("experiment_exposure", { experiment: Object.keys(EXPERIMENTS)[position]!, variant })
    );
    if (next() < 0.35) push("search", { query: pick(SEARCHES) });
    const views = 1 + Math.floor(next() * 3);
    let productId = pick(VIEWED);
    for (let view = 0; view < views; view += 1) {
      productId = pick(VIEWED);
      push("page_view", { path: `/product/${productId}` });
      push("view_item", { productId });
    }
    if (next() < 0.12) push("add_to_wishlist", { productId });
    if (next() < 0.08) push("generate_lead", { source: "footer", method: "newsletter" });
    if (next() > 0.5) continue;
    push("add_to_cart", { productId, quantity: 1 });
    if (next() > 0.6) continue;
    push("page_view", { path: "/checkout" });
    push("begin_checkout", { items: 1 });
    if (next() > 0.55 * lift) continue;
    push("purchase", { value: Math.round((40 + next() * 260) * 100) / 100, currency: "USD" });
  }
  return events.sort((a, b) => a.at.localeCompare(b.at));
}

/** Synthetic cookie-banner decisions of the same period (consent opt-in rates). */
export function syntheticConsent(now: Date, count = 30, days = 14): ConsentRecord[] {
  const next = random(4242);
  return Array.from({ length: count }, (_, index) => {
    const roll = next();
    const method: ConsentRecord["method"] =
      roll < 0.6 ? "accept_all" : roll < 0.85 ? "reject_all" : "custom";
    const choices =
      method === "accept_all"
        ? { analytics: true, marketing: true, personalization: true }
        : method === "reject_all"
          ? { analytics: false, marketing: false, personalization: false }
          : { analytics: next() < 0.7, marketing: next() < 0.3, personalization: next() < 0.6 };
    return {
      id: `synthetic-consent-${index + 1}`,
      at: new Date(now.getTime() - Math.floor(next() * days * DAY)).toISOString(),
      method,
      choices,
      policyVersion: CONSENT_POLICY_VERSION,
      synthetic: true,
    };
  }).sort((a, b) => a.at.localeCompare(b.at));
}

/** Content slice demo data: Emma's wedding registry, synthetic analytics and consent records. */
export function seedServiceData(context: SeedContext): void {
  useRegistryStore.getState().replaceAll([demoRegistry(context)]);
  useAnalyticsStore.setState({
    events: syntheticEvents(context.now).slice(-(MAX_EVENTS - 100)),
  });
  useConsentLogStore.getState().replaceAll(syntheticConsent(context.now));
}
