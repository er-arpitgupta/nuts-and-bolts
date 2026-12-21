import { availabilityProblem, normalizeCode } from "./engine";
import type { PromotionInput } from "./store";
import type { Promotion, PromotionKind } from "./types";

/** Back-office helpers for promotions: status, the edit form's draft and its validation. */

export const PROMOTION_KINDS = [
  "percent",
  "amount",
  "free_shipping",
  "bogo",
  "gift",
] as const satisfies readonly PromotionKind[];

/** Lifecycle shown in the back office (labels: `admin.promotions.status.<status>`). */
export type PromotionStatus = "live" | "scheduled" | "expired" | "inactive" | "used_up";

export function promotionStatus(promotion: Promotion, now: number): PromotionStatus {
  switch (availabilityProblem(promotion, now)) {
    case "inactive":
      return "inactive";
    case "notStarted":
      return "scheduled";
    case "expired":
      return "expired";
    case "usedUp":
      return "used_up";
    default:
      return "live";
  }
}

/** The edit form's values (numbers and dates as typed). */
export interface PromotionDraft {
  name: string;
  code: string;
  kind: PromotionKind;
  value: string;
  categories: string[];
  productIds: number[];
  minSubtotal: string;
  /** `<input type="datetime-local">` value (local time) or "". */
  startsAt: string;
  endsAt: string;
  flash: boolean;
  affiliate: string;
  giftProductId: number | null;
  firstOrderOnly: boolean;
  maxUses: string;
  active: boolean;
}

export type PromotionProblem =
  | "required"
  | "tooLong"
  | "codeFormat"
  | "codeTaken"
  | "percentRange"
  | "positive"
  | "notNegative"
  | "integer"
  | "endBeforeStart"
  | "flashRules"
  | "giftProduct";

export type PromotionErrors = Partial<Record<keyof PromotionDraft, PromotionProblem>>;

const NAME_MAX = 80;
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,19}$/;

const pad = (value: number) => String(value).padStart(2, "0");

/** ISO timestamp → datetime-local value in the operator's time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** datetime-local value → ISO timestamp (null when empty or invalid). */
export function fromLocalInput(value: string): string | null {
  if (!value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export const emptyPromotionDraft = (): PromotionDraft => ({
  name: "",
  code: "",
  kind: "percent",
  value: "10",
  categories: [],
  productIds: [],
  minSubtotal: "0",
  startsAt: "",
  endsAt: "",
  flash: false,
  affiliate: "",
  giftProductId: null,
  firstOrderOnly: false,
  maxUses: "",
  active: true,
});

export const draftFromPromotion = (promotion: Promotion): PromotionDraft => ({
  name: promotion.name,
  code: promotion.code ?? "",
  kind: promotion.kind,
  value: String(promotion.value),
  categories: [...promotion.categories],
  productIds: [...promotion.productIds],
  minSubtotal: String(promotion.minSubtotal),
  startsAt: toLocalInput(promotion.startsAt),
  endsAt: toLocalInput(promotion.endsAt),
  flash: promotion.flash,
  affiliate: promotion.affiliate ?? "",
  giftProductId: promotion.giftProductId,
  firstOrderOnly: promotion.firstOrderOnly,
  maxUses: promotion.maxUses === null ? "" : String(promotion.maxUses),
  active: promotion.active,
});

/** Whether the kind takes a value (percent off, amount off, BOGO discount). */
export const kindHasValue = (kind: PromotionKind) =>
  kind === "percent" || kind === "amount" || kind === "bogo";

const parseNumber = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));

/**
 * Validates the form: a unique code (normalised like customers type it), a value that fits the
 * kind, a scope, an end after the start, flash-sale rules (automatic percent cuts with an end
 * date) and a gift product for gifts. Returns the input to save when there is no error.
 */
export function validatePromotionDraft(
  draft: PromotionDraft,
  existing: readonly Promotion[],
  editingId?: string
): { errors: PromotionErrors; input: PromotionInput | null } {
  const errors: PromotionErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = "required";
  else if (name.length > NAME_MAX) errors.name = "tooLong";

  const code = draft.code.trim() ? normalizeCode(draft.code) : null;
  if (code && !CODE_PATTERN.test(code)) errors.code = "codeFormat";
  else if (
    code &&
    existing.some((promotion) => promotion.code === code && promotion.id !== editingId)
  )
    errors.code = "codeTaken";

  const value = parseNumber(draft.value);
  if (kindHasValue(draft.kind)) {
    if (!Number.isFinite(value) || value <= 0) errors.value = "positive";
    else if ((draft.kind === "percent" || draft.kind === "bogo") && value > 100)
      errors.value = "percentRange";
  }
  if (draft.kind === "gift" && draft.giftProductId === null) errors.giftProductId = "giftProduct";

  const minSubtotal = draft.minSubtotal.trim() === "" ? 0 : Number(draft.minSubtotal);
  if (!Number.isFinite(minSubtotal) || minSubtotal < 0) errors.minSubtotal = "notNegative";

  const startsAt = fromLocalInput(draft.startsAt);
  const endsAt = fromLocalInput(draft.endsAt);
  if (draft.startsAt.trim() && !startsAt) errors.startsAt = "required";
  if (draft.endsAt.trim() && !endsAt) errors.endsAt = "required";
  else if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt))
    errors.endsAt = "endBeforeStart";
  if (draft.flash && (draft.kind !== "percent" || code !== null || !endsAt))
    errors.flash = "flashRules";

  const maxUses = draft.maxUses.trim() === "" ? null : Number(draft.maxUses);
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) errors.maxUses = "integer";
  if (draft.affiliate.trim().length > NAME_MAX) errors.affiliate = "tooLong";

  if (Object.keys(errors).length) return { errors, input: null };
  return {
    errors,
    input: {
      name,
      code,
      kind: draft.kind,
      value: kindHasValue(draft.kind) ? value : 0,
      categories: [...draft.categories],
      productIds: [...draft.productIds],
      minSubtotal,
      startsAt,
      endsAt,
      flash: draft.flash,
      affiliate: draft.affiliate.trim() || null,
      giftProductId: draft.kind === "gift" ? draft.giftProductId : null,
      firstOrderOnly: draft.firstOrderOnly,
      maxUses,
      active: draft.active,
    },
  };
}

/** Sort order of the list: live first, then scheduled, inactive, used up and expired. */
export const STATUS_ORDER: Record<PromotionStatus, number> = {
  live: 0,
  scheduled: 1,
  inactive: 2,
  used_up: 3,
  expired: 4,
};
