import { addBusinessDays, toDateInputValue } from "@nb/platform/lib/date";
import type { Branch } from "@nb/commerce/location";
import type { FulfilmentMethod } from "@/entities/order/model/types";

/**
 * Delivery options of the Shop and their dates (pure). Prices are USD. Seeded orders use the same
 * prices (see app/bootstrap/seed-orders.ts): standard $5.99 (free from the free-shipping
 * threshold, $75 in the demo), express $12.99.
 */
interface ShippingMethod {
  id: FulfilmentMethod;
  price: number;
  /** Business days to delivery after dispatch: [earliest, latest]. 0 for click & collect. */
  businessDays: readonly [number, number];
  /** Ships to an address (click & collect does not). */
  delivers: boolean;
  /** The customer picks a delivery date and a time window. */
  slots: boolean;
  /** Free-delivery promotions apply (standard delivery only). */
  freeShippingEligible: boolean;
}

const STANDARD_SHIPPING = 5.99;
const EXPRESS_SHIPPING = 12.99;
const NEXT_DAY_SHIPPING = 19.99;

export const SHIPPING_METHODS: readonly ShippingMethod[] = [
  {
    id: "standard",
    price: STANDARD_SHIPPING,
    businessDays: [3, 5],
    delivers: true,
    slots: false,
    freeShippingEligible: true,
  },
  {
    id: "express",
    price: EXPRESS_SHIPPING,
    businessDays: [1, 2],
    delivers: true,
    slots: false,
    freeShippingEligible: false,
  },
  {
    id: "next_day",
    price: NEXT_DAY_SHIPPING,
    businessDays: [1, 1],
    delivers: true,
    slots: true,
    freeShippingEligible: false,
  },
  {
    id: "click_collect",
    price: 0,
    businessDays: [0, 0],
    delivers: false,
    slots: false,
    freeShippingEligible: false,
  },
];

/** Every fulfilment method, in display order (the ids of SHIPPING_METHODS). */
export const FULFILMENT_METHODS: readonly FulfilmentMethod[] = [
  "standard",
  "express",
  "next_day",
  "click_collect",
];

export const shippingMethodOf = (id: FulfilmentMethod): ShippingMethod =>
  SHIPPING_METHODS.find((method) => method.id === id) ?? SHIPPING_METHODS[0]!;

/** Delivery charge of a method; standard delivery is free when a free-shipping offer applies. */
export function shippingCost(id: FulfilmentMethod, freeShipping: boolean): number {
  const method = shippingMethodOf(id);
  return method.freeShippingEligible && freeShipping ? 0 : method.price;
}

/** Orders placed before this hour (local time) on a business day are dispatched the same day. */
const DISPATCH_CUTOFF_HOUR = 14;
/** Click & collect orders are ready this many hours after the order (when the branch is open). */
const PICKUP_READY_HOURS = 2;
/** Business days to move stock to a branch that doesn't hold every item. */
const PICKUP_TRANSFER_DAYS = 2;
/** Next-day delivery dates offered. */
const SLOT_DAYS = 5;

/** Next-day delivery time windows (labels: formatHours from @nb/commerce/location). */
export const DELIVERY_WINDOWS = ["08:00-12:00", "12:00-17:00", "17:00-21:00"] as const;
export type DeliveryWindow = (typeof DELIVERY_WINDOWS)[number];

const isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

/** The day parcels leave the warehouse: today before the cut-off on a business day, else the next one. */
export function dispatchDate(now: Date, releaseDate: string | null = null): Date {
  const release = releaseDate ? new Date(releaseDate) : null;
  const start = release && release.getTime() > now.getTime() ? release : now;
  const sameDay = start === now && !isWeekend(now) && now.getHours() < DISPATCH_CUTOFF_HOUR;
  return sameDay ? new Date(now) : addBusinessDays(start, 1);
}

/** yyyy-mm-dd → local midnight (`new Date("2026-12-01")` would be UTC). */
export function parseDay(value: string): Date {
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

/**
 * Dates offered for next-day delivery: the day after dispatch and the following days, Monday to
 * Saturday (no Sunday deliveries).
 */
export function nextDayDates(now: Date, count = SLOT_DAYS): string[] {
  const dates: string[] = [];
  const day = dispatchDate(now);
  while (dates.length < count) {
    day.setDate(day.getDate() + 1);
    if (day.getDay() !== 0) dates.push(toDateInputValue(day));
  }
  return dates;
}

interface DeliverySlot {
  date: string;
  window: string;
}

/** Earliest and latest delivery dates of a home-delivery method (or the chosen slot's day). */
export function deliveryEstimate(
  id: FulfilmentMethod,
  now: Date,
  {
    releaseDate = null,
    slot = null,
  }: { releaseDate?: string | null; slot?: DeliverySlot | null } = {}
): { from: Date; to: Date } {
  const method = shippingMethodOf(id);
  if (method.slots && slot && /^\d{4}-\d{2}-\d{2}$/.test(slot.date)) {
    const day = parseDay(slot.date);
    return { from: day, to: day };
  }
  const dispatch = dispatchDate(now, releaseDate);
  const [earliest, latest] = method.businessDays;
  return {
    from: addBusinessDays(dispatch, earliest),
    to: addBusinessDays(dispatch, latest),
  };
}

const minutesOf = (value: string) => {
  const [hours = 0, minutes = 0] = value.split(":").map(Number);
  return hours * 60 + minutes;
};

/** Opening and closing minutes of a branch on a day (null = closed). */
function hoursOn(branch: Pick<Branch, "hours">, day: Date): [number, number] | null {
  const hours = branch.hours[day.getDay()];
  if (!hours) return null;
  const [open = "", close = ""] = hours.split("-");
  return [minutesOf(open), minutesOf(close)];
}

/**
 * When a click & collect order can be picked up: two hours after the order while the branch is
 * open (from opening time otherwise), or after a stock transfer when the branch lacks an item.
 */
export function pickupReadyAt(
  branch: Pick<Branch, "hours">,
  now: Date,
  { transfer = false }: { transfer?: boolean } = {}
): Date {
  const start = transfer ? addBusinessDays(now, PICKUP_TRANSFER_DAYS) : new Date(now);
  if (transfer) start.setHours(0, 0, 0, 0);
  for (let offset = 0; offset < 14; offset += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + offset);
    if (offset > 0) day.setHours(0, 0, 0, 0);
    const hours = hoursOn(branch, day);
    if (!hours) continue;
    const [open, close] = hours;
    const current = day.getHours() * 60 + day.getMinutes();
    const ready = Math.max(current, open) + PICKUP_READY_HOURS * 60;
    if (ready <= close) {
      const result = new Date(day);
      result.setHours(0, Math.ceil(ready / 15) * 15, 0, 0);
      return result;
    }
  }
  return addBusinessDays(now, PICKUP_TRANSFER_DAYS + 1);
}
