import type { CodeProblem, Promotion } from "@/entities/promotion";
import { availabilityProblem, isLive, normalizeCode } from "@/entities/promotion";

/** Problems that make an affiliate code unusable before it reaches the cart. */
type UnavailableReason = Extract<CodeProblem, "inactive" | "expired" | "notStarted" | "usedUp">;

export type Landing =
  | { kind: "affiliate"; promotion: Promotion }
  | { kind: "unavailable"; promotion: Promotion; reason: UnavailableReason }
  | {
      kind: "referral";
      code: string;
      referrer: { id: string; name: string };
      /** The visitor opened their own link. */
      own: boolean;
      /** Welcome offer for new customers, if one is live. */
      welcome: Promotion | null;
    }
  | { kind: "invalid"; code: string };

/** Code of the welcome offer referred friends get. */
const WELCOME_CODE = "WELCOME10";

const decode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * What a /r/:code link is: an affiliate partner's promotion code (usable or not), a customer's
 * referral code, or nothing we know.
 */
export function resolveLanding(
  raw: string | undefined,
  {
    promotions,
    findReferrer,
    viewerId,
    now,
  }: {
    promotions: readonly Promotion[];
    findReferrer: (code: string) => { id: string; name: string } | null;
    viewerId: string | null;
    now: number;
  }
): Landing {
  const code = normalizeCode(decode(raw ?? ""));
  if (!code) return { kind: "invalid", code };
  const promotion = promotions.find(
    (candidate) => candidate.code === code && candidate.affiliate !== null
  );
  if (promotion) {
    const reason = availabilityProblem(promotion, now);
    return reason
      ? { kind: "unavailable", promotion, reason: reason as UnavailableReason }
      : { kind: "affiliate", promotion };
  }
  const referrer = findReferrer(code);
  if (referrer)
    return {
      kind: "referral",
      code,
      referrer,
      own: referrer.id === viewerId,
      welcome:
        promotions.find((candidate) => candidate.code === WELCOME_CODE && isLive(candidate, now)) ??
        null,
    };
  return { kind: "invalid", code };
}

/** Where "Shop now" goes: the promotion's only category, or the whole catalogue. */
export const landingTarget = (promotion: Pick<Promotion, "categories" | "productIds">) =>
  promotion.categories.length === 1 && !promotion.productIds.length
    ? `/category/${promotion.categories[0]}`
    : "/products";

/** Remaining uses when the code is capped (null when unlimited). */
export const usesLeft = (promotion: Pick<Promotion, "maxUses" | "uses">) =>
  promotion.maxUses === null ? null : Math.max(promotion.maxUses - promotion.uses, 0);
