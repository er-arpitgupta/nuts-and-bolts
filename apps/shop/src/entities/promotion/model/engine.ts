import type { AppliedPromotion, CartPromotions, CodeProblem, PricedItem, Promotion } from "./types";

const round2 = (value: number) => Math.round(value * 100) / 100;
const time = (iso: string | null) => (iso ? Date.parse(iso) : null);

export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");

/** Why a promotion cannot be used at `now` (null = usable). Ignores order-specific rules. */
export function availabilityProblem(promotion: Promotion, now: number): CodeProblem | null {
  if (!promotion.active) return "inactive";
  const starts = time(promotion.startsAt);
  const ends = time(promotion.endsAt);
  if (starts !== null && now < starts) return "notStarted";
  if (ends !== null && now >= ends) return "expired";
  if (promotion.maxUses !== null && promotion.uses >= promotion.maxUses) return "usedUp";
  return null;
}

export const isLive = (promotion: Promotion, now: number) =>
  availabilityProblem(promotion, now) === null;

/** Whether a product is in the promotion's scope (no categories and no products = everything). */
export function inScope(
  promotion: Pick<Promotion, "categories" | "productIds">,
  product: { id?: number; productId?: number; category: string }
): boolean {
  const id = product.id ?? product.productId;
  if (!promotion.categories.length && !promotion.productIds.length) return true;
  return (
    promotion.categories.includes(product.category) ||
    (id !== undefined && promotion.productIds.includes(id))
  );
}

/** The live flash sale with the biggest cut for a product, if any. */
export function flashSaleFor(
  product: { id: number; category: string },
  promotions: readonly Promotion[],
  now: number
): Promotion | null {
  let best: Promotion | null = null;
  for (const promotion of promotions) {
    if (!promotion.flash || promotion.kind !== "percent" || !isLive(promotion, now)) continue;
    if (!inScope(promotion, product)) continue;
    if (!best || promotion.value > best.value) best = promotion;
  }
  return best;
}

/** What the customer pays for one unit right now (the product price minus any flash sale). */
export function unitPriceFor(
  product: { id: number; category: string; price: number },
  promotions: readonly Promotion[],
  now: number
): number {
  const flash = flashSaleFor(product, promotions, now);
  return flash ? round2(product.price * (1 - flash.value / 100)) : product.price;
}

/** Live flash sales, soonest ending first (the deals page countdowns). */
export const liveFlashSales = (promotions: readonly Promotion[], now: number) =>
  promotions
    .filter((promotion) => promotion.flash && isLive(promotion, now))
    .sort((a, b) => (time(a.endsAt) ?? Infinity) - (time(b.endsAt) ?? Infinity));

/** Order subtotal from which delivery is free (automatic free-shipping promotion), or null. */
export function freeShippingThreshold(
  promotions: readonly Promotion[],
  now: number
): number | null {
  const thresholds = promotions
    .filter(
      (promotion) =>
        promotion.kind === "free_shipping" && promotion.code === null && isLive(promotion, now)
    )
    .map((promotion) => promotion.minSubtotal);
  return thresholds.length ? Math.min(...thresholds) : null;
}

function discountOf(promotion: Promotion, items: readonly PricedItem[]): number {
  const eligible = items.filter((item) => inScope(promotion, item));
  const eligibleTotal = eligible.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  switch (promotion.kind) {
    case "percent":
      return round2((eligibleTotal * promotion.value) / 100);
    case "amount":
      return round2(Math.min(promotion.value, eligibleTotal));
    case "bogo": {
      // Pair units from the most expensive down; the cheaper unit of each pair gets the discount.
      const units = eligible
        .flatMap((item) => Array.from({ length: item.quantity }, () => item.unitPrice))
        .sort((a, b) => b - a);
      let total = 0;
      for (let index = 1; index < units.length; index += 2) total += units[index]!;
      return round2((total * promotion.value) / 100);
    }
    default:
      return 0;
  }
}

/**
 * Applies the automatic promotions and the entered codes to an order. At most one code that takes
 * money off is used (the first valid one); free-shipping codes and automatic offers combine with it.
 */
export function evaluatePromotions({
  items,
  codes,
  promotions,
  now,
  isFirstOrder,
}: {
  items: readonly PricedItem[];
  codes: readonly string[];
  promotions: readonly Promotion[];
  now: number;
  isFirstOrder: boolean;
}): CartPromotions {
  const subtotal = round2(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
  const applied: AppliedPromotion[] = [];
  const rejected: CartPromotions["rejected"] = [];
  const qualifies = (promotion: Promotion): CodeProblem | null => {
    const problem = availabilityProblem(promotion, now);
    if (problem) return problem;
    if (subtotal < promotion.minSubtotal) return "minimum";
    if (promotion.firstOrderOnly && !isFirstOrder) return "firstOrder";
    if (
      promotion.kind !== "free_shipping" &&
      promotion.kind !== "gift" &&
      !items.some((item) => inScope(promotion, item))
    )
      return "notApplicable";
    return null;
  };

  for (const promotion of promotions) {
    if (promotion.code !== null || promotion.flash || qualifies(promotion)) continue;
    applied.push({ promotion, amount: discountOf(promotion, items) });
  }

  let moneyCodeUsed = false;
  const seen = new Set<string>();
  for (const raw of codes) {
    const code = normalizeCode(raw);
    if (seen.has(code)) {
      rejected.push({ code, problem: "duplicate" });
      continue;
    }
    seen.add(code);
    const promotion = promotions.find((candidate) => candidate.code === code);
    if (!promotion) {
      rejected.push({ code, problem: "unknown" });
      continue;
    }
    const problem = qualifies(promotion);
    if (problem) {
      rejected.push({
        code,
        problem,
        ...(problem === "minimum" ? { minSubtotal: promotion.minSubtotal } : {}),
      });
      continue;
    }
    const takesMoney =
      promotion.kind === "percent" || promotion.kind === "amount" || promotion.kind === "bogo";
    if (takesMoney && moneyCodeUsed) {
      rejected.push({ code, problem: "duplicate" });
      continue;
    }
    moneyCodeUsed ||= takesMoney;
    applied.push({ promotion, amount: discountOf(promotion, items) });
  }

  const discount = round2(
    Math.min(
      applied.reduce((sum, entry) => sum + entry.amount, 0),
      subtotal
    )
  );
  return {
    applied,
    discount,
    freeShipping: applied.some((entry) => entry.promotion.kind === "free_shipping"),
    gifts: applied
      .filter((entry) => entry.promotion.kind === "gift" && entry.promotion.giftProductId !== null)
      .map((entry) => entry.promotion.giftProductId!),
    rejected,
  };
}
