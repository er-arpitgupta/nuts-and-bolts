/** Rewards programme (pure): tiers by lifetime points, earning and the points ledger. */

/** Tiers by lifetime points (labels: `loyalty.tier.<id>`). Earning starts at 1 point per $1. */
export const LOYALTY_TIERS = [
  { id: "bronze", min: 0, multiplier: 1 },
  { id: "silver", min: 500, multiplier: 1 },
  { id: "gold", min: 1500, multiplier: 1.25 },
  { id: "platinum", min: 5000, multiplier: 1.5 },
] as const;
export type LoyaltyTier = (typeof LOYALTY_TIERS)[number]["id"];

/** Points for joining, and for the referrer when a referred friend places a first order. */
export const WELCOME_BONUS = 200;
export const REFERRAL_BONUS = 250;

/** Ledger entry kinds (labels: `loyalty.kind.<kind>`). */
export type LedgerKind =
  "earn" | "redeem" | "welcome" | "referral" | "reversal" | "refund" | "adjustment";

export interface LedgerEntry {
  id: string;
  customerId: string;
  kind: LedgerKind;
  /** Signed: positive adds points, negative takes them away. */
  points: number;
  orderNumber: string | null;
  /** Referred friend's name, operator note… */
  note: string;
  /** Friend whose first order earned a referral bonus (once per friend). */
  referralId: string | null;
  at: string;
}

/** Kinds that count towards the tier (redemptions and their refunds don't). */
const LIFETIME_KINDS: readonly LedgerKind[] = [
  "earn",
  "welcome",
  "referral",
  "reversal",
  "adjustment",
];

export const balanceOf = (entries: readonly Pick<LedgerEntry, "points">[]) =>
  Math.max(
    entries.reduce((sum, entry) => sum + entry.points, 0),
    0
  );

export const lifetimeOf = (entries: readonly Pick<LedgerEntry, "points" | "kind">[]) =>
  Math.max(
    entries
      .filter((entry) => LIFETIME_KINDS.includes(entry.kind))
      .reduce((sum, entry) => sum + entry.points, 0),
    0
  );

export function tierFor(lifetime: number) {
  let current: (typeof LOYALTY_TIERS)[number] = LOYALTY_TIERS[0];
  for (const tier of LOYALTY_TIERS) if (lifetime >= tier.min) current = tier;
  return current;
}

/** The next tier and how far away it is (null at the top tier). */
export function nextTierFor(lifetime: number) {
  const current = tierFor(lifetime);
  const next = LOYALTY_TIERS.find((tier) => tier.min > current.min);
  if (!next) return null;
  const span = next.min - current.min;
  return {
    tier: next,
    remaining: next.min - lifetime,
    percent: Math.min(Math.max(Math.round(((lifetime - current.min) / span) * 100), 0), 100),
  };
}

/** Points an order earns: 1 per $1 of merchandise after discounts, times the tier multiplier. */
export const pointsForPurchase = (merchandise: number, tier: LoyaltyTier = "bronze") =>
  Math.max(
    Math.round(
      merchandise * (LOYALTY_TIERS.find((candidate) => candidate.id === tier)?.multiplier ?? 1)
    ),
    0
  );

interface LoyaltySummary {
  balance: number;
  lifetime: number;
  tier: LoyaltyTier;
  multiplier: number;
  next: ReturnType<typeof nextTierFor>;
}

export function summarize(entries: readonly LedgerEntry[]): LoyaltySummary {
  const lifetime = lifetimeOf(entries);
  const tier = tierFor(lifetime);
  return {
    balance: balanceOf(entries),
    lifetime,
    tier: tier.id,
    multiplier: tier.multiplier,
    next: nextTierFor(lifetime),
  };
}

/** Points earned and redeemed by an order that are still on the ledger (for a cancellation). */
export function orderPoints(entries: readonly LedgerEntry[], orderNumber: string) {
  const own = entries.filter((entry) => entry.orderNumber === orderNumber);
  const sum = (kinds: LedgerKind[]) =>
    own
      .filter((entry) => kinds.includes(entry.kind))
      .reduce((total, entry) => total + entry.points, 0);
  return {
    earned: Math.max(sum(["earn", "reversal"]), 0),
    redeemed: Math.max(-sum(["redeem", "refund"]), 0),
  };
}
