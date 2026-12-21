import { addBusinessDays } from "@nb/platform/lib/date";
import { isOpenNow, stockAtBranch, type Branch } from "@nb/commerce/location";
import { LEAD_TIME_DAYS, type LeadTime } from "@/entities/product";

/** Delivery estimates by postcode and click & collect availability (pure, unit-tested). */

/** Business days before an order is dispatched: fastest and slowest (LEAD_TIME_DAYS). */
const DISPATCH_MIN: Record<LeadTime, number> = {
  overnight: 1,
  "1-2d": 1,
  "3-5d": 3,
  "1w": 5,
  "2w": 10,
  "1m": 20,
};

/** "78704", "a1n 5b8 " → "A1N 5B8"; null when it does not look like a ZIP or postal code. */
export function normalizePostcode(input: string): string | null {
  const value = String(input ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
  return /^[A-Z0-9][A-Z0-9 -]{1,8}[A-Z0-9]$/.test(value) && /\d/.test(value) ? value : null;
}

/**
 * Business days in transit from the warehouse (Austin, TX): US ZIP codes by their first digit
 * (distance zones), other postcodes 3–5 days.
 */
export function transitDays(postcode: string): { min: number; max: number } {
  if (/^\d{5}(-\d{4})?$/.test(postcode)) {
    const zone = [4, 4, 4, 3, 3, 3, 2, 1, 2, 4][Number(postcode[0])]!;
    return { min: zone, max: zone + 1 };
  }
  return { min: 3, max: 5 };
}

interface DeliveryEstimate {
  /** Earliest and latest delivery day. */
  from: Date;
  to: Date;
}

/**
 * When an order placed now arrives: dispatch (the lead time, from the release date for
 * pre-orders) plus transit to the postcode, counted in business days.
 */
export function deliveryEstimate({
  leadTime,
  postcode,
  now,
  preorderDate = null,
}: {
  leadTime: LeadTime;
  postcode: string;
  now: Date;
  preorderDate?: string | null;
}): DeliveryEstimate {
  const release = preorderDate ? new Date(preorderDate) : null;
  const start = release && release > now ? release : now;
  const transit = transitDays(postcode);
  return {
    from: addBusinessDays(start, DISPATCH_MIN[leadTime] + transit.min),
    to: addBusinessDays(start, LEAD_TIME_DAYS[leadTime] + transit.max),
  };
}

interface BranchStock {
  branch: Branch;
  stock: number;
  open: boolean;
  /** Today's opening hours ("07:00-17:00") or null when closed all day. */
  hoursToday: string | null;
}

/** Stock and opening state per branch, best stocked first (click & collect). */
export function branchStock(
  productId: number,
  stock: number,
  branches: readonly Branch[],
  now: number
): BranchStock[] {
  const date = new Date(now);
  return branches
    .map((branch) => ({
      branch,
      stock: stockAtBranch(productId, stock, branch.id),
      open: isOpenNow(branch, date),
      hoursToday: branch.hours[date.getDay()] ?? null,
    }))
    .sort((a, b) => b.stock - a.stock || a.branch.name.localeCompare(b.branch.name));
}
