/** What a promotion gives (labels: `promotions.kind.<kind>`). */
export type PromotionKind = "percent" | "amount" | "free_shipping" | "bogo" | "gift";

/**
 * A promotion of the Shop. With a `code` the customer enters it in the cart; without one it applies
 * automatically. Flash sales are automatic, time-boxed price cuts shown with a countdown.
 */
export interface Promotion {
  id: string;
  /** Upper-case code the customer enters; null = automatic. */
  code: string | null;
  kind: PromotionKind;
  /** Percent off (percent, bogo: off the cheaper unit of each pair) or USD amount off (amount). */
  value: number;
  /** Categories it is limited to (empty = any). */
  categories: string[];
  /** Products it is limited to (empty = any). */
  productIds: number[];
  /** Order subtotal (USD, after flash prices) needed to qualify. */
  minSubtotal: number;
  startsAt: string | null;
  endsAt: string | null;
  flash: boolean;
  /** Influencer or affiliate partner the code belongs to (shown on the landing page). */
  affiliate: string | null;
  /** Product given for free (kind "gift"). */
  giftProductId: number | null;
  /** Only for a customer's first order (welcome codes). */
  firstOrderOnly: boolean;
  maxUses: number | null;
  uses: number;
  active: boolean;
  /** Back-office name (customers see a generated description). */
  name: string;
}

/** Why a code was not applied (messages: `promotions.invalid.<reason>`). */
export type CodeProblem =
  | "unknown"
  | "inactive"
  | "expired"
  | "notStarted"
  | "usedUp"
  | "minimum"
  | "firstOrder"
  | "notApplicable"
  | "duplicate";

export interface PricedItem {
  productId: number;
  category: string;
  /** Unit price after any flash sale. */
  unitPrice: number;
  quantity: number;
}

export interface AppliedPromotion {
  promotion: Promotion;
  /** Money taken off the order (0 for free shipping and gifts). */
  amount: number;
}

export interface CartPromotions {
  applied: AppliedPromotion[];
  discount: number;
  freeShipping: boolean;
  /** Product ids added for free. */
  gifts: number[];
  rejected: Array<{ code: string; problem: CodeProblem; minSubtotal?: number }>;
}
