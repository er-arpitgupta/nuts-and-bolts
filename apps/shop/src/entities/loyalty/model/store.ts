import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import {
  REFERRAL_BONUS,
  WELCOME_BONUS,
  orderPoints,
  summarize,
  tierFor,
  lifetimeOf,
  type LedgerEntry,
  type LedgerKind,
  type LoyaltyTier,
} from "./loyalty";

interface LoyaltyState {
  entries: LedgerEntry[];
  replaceAll(entries: LedgerEntry[]): void;
  add(entries: LedgerEntry[]): void;
  removeCustomer(customerId: string): void;
}

/** Points ledgers of every customer (a stand-in for the loyalty service). */
export const useLoyaltyStore = createPersistedStore<LoyaltyState>(
  { name: "loyalty", partialize: ({ entries }) => ({ entries }) },
  (set) => ({
    entries: [],
    replaceAll: (entries) => set({ entries }),
    add: (entries) => set((state) => ({ entries: [...entries, ...state.entries] })),
    removeCustomer: (customerId) =>
      set((state) => ({
        entries: state.entries.filter((entry) => entry.customerId !== customerId),
      })),
  })
);

export function ledgerEntry(
  customerId: string,
  kind: LedgerKind,
  points: number,
  fields: Partial<Pick<LedgerEntry, "orderNumber" | "note" | "referralId">> = {},
  now: Date = new Date()
): LedgerEntry {
  return {
    id: createId("pts"),
    customerId,
    kind,
    points: Math.round(points),
    orderNumber: fields.orderNumber ?? null,
    note: fields.note ?? "",
    referralId: fields.referralId ?? null,
    at: now.toISOString(),
  };
}

const entriesOf = (customerId: string) =>
  useLoyaltyStore.getState().entries.filter((entry) => entry.customerId === customerId);

export const loyaltySummaryOf = (customerId: string) => summarize(entriesOf(customerId));

/** Result of a change: the tier before and after (for "tier upgraded" messages). */
interface TierChange {
  before: LoyaltyTier;
  after: LoyaltyTier;
  upgraded: boolean;
}

function record(customerId: string, entries: LedgerEntry[]): TierChange {
  const before = tierFor(lifetimeOf(entriesOf(customerId))).id;
  if (entries.length) useLoyaltyStore.getState().add(entries);
  const after = tierFor(lifetimeOf(entriesOf(customerId))).id;
  return { before, after, upgraded: before !== after && entries.some((entry) => entry.points > 0) };
}

/** Ledger operations used by checkout, cancellations, sign-up and referrals. */
export const loyaltyActions = {
  /** Points for a placed order (and the points spent on it). */
  recordOrder(
    customerId: string,
    { orderNumber, earned, redeemed }: { orderNumber: string; earned: number; redeemed: number },
    now: Date = new Date()
  ): TierChange {
    const entries: LedgerEntry[] = [];
    if (redeemed > 0)
      entries.push(ledgerEntry(customerId, "redeem", -redeemed, { orderNumber }, now));
    if (earned > 0) entries.push(ledgerEntry(customerId, "earn", earned, { orderNumber }, now));
    return record(customerId, entries);
  },
  welcome(customerId: string, now: Date = new Date()): TierChange {
    return record(customerId, [ledgerEntry(customerId, "welcome", WELCOME_BONUS, {}, now)]);
  },
  /** Bonus for the referrer when a friend places a first order (once per friend). */
  referral(
    referrerId: string,
    friend: { id: string; name: string },
    now: Date = new Date()
  ): (TierChange & { points: number }) | null {
    if (entriesOf(referrerId).some((entry) => entry.referralId === friend.id)) return null;
    const change = record(referrerId, [
      ledgerEntry(
        referrerId,
        "referral",
        REFERRAL_BONUS,
        { note: friend.name, referralId: friend.id },
        now
      ),
    ]);
    return { ...change, points: REFERRAL_BONUS };
  },
  /** Cancelled order: takes back the points it earned and returns the points spent on it. */
  reverseOrder(customerId: string, orderNumber: string, now: Date = new Date()) {
    const { earned, redeemed } = orderPoints(entriesOf(customerId), orderNumber);
    const entries: LedgerEntry[] = [];
    if (earned > 0)
      entries.push(ledgerEntry(customerId, "reversal", -earned, { orderNumber }, now));
    if (redeemed > 0)
      entries.push(ledgerEntry(customerId, "refund", redeemed, { orderNumber }, now));
    record(customerId, entries);
    return { earned, redeemed };
  },
};

/** The customer's ledger (newest first) and balance, tier and progress (reactive). */
export function useLoyalty(customerId: string | null | undefined) {
  const entries = useLoyaltyStore(
    useShallow((state) =>
      customerId ? state.entries.filter((entry) => entry.customerId === customerId) : []
    )
  );
  return useMemo(() => {
    const sorted = [...entries].sort((a, b) => b.at.localeCompare(a.at));
    return { entries: sorted, ...summarize(entries) };
  }, [entries]);
}
