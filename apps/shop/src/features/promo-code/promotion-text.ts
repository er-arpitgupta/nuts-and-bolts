import { useCallback } from "react";
import { useI18n } from "@nb/platform/i18n";
import type { CodeProblem, Promotion } from "@/entities/promotion";

/** Customer-facing description of a promotion ("$20 off orders over $150", "Free delivery"…). */
export function usePromotionText() {
  const { t, formatMoney } = useI18n();
  return useCallback(
    (promotion: Promotion) => {
      const min = promotion.minSubtotal > 0 ? formatMoney(promotion.minSubtotal) : null;
      const scoped = promotion.categories.length > 0 || promotion.productIds.length > 0;
      switch (promotion.kind) {
        case "percent":
          return scoped
            ? t("cart.offer.percentScoped", { value: promotion.value })
            : t("cart.offer.percent", { value: promotion.value });
        case "amount":
          return min
            ? t("cart.offer.amountMin", { amount: formatMoney(promotion.value), min })
            : t("cart.offer.amount", { amount: formatMoney(promotion.value) });
        case "free_shipping":
          return min ? t("cart.offer.free_shippingMin", { min }) : t("cart.offer.free_shipping");
        case "bogo":
          return t("cart.offer.bogo", { value: promotion.value });
        case "gift":
          return min ? t("cart.offer.giftMin", { min }) : t("cart.offer.gift");
      }
    },
    [t, formatMoney]
  );
}

/** Why a code wasn't applied, in words ("Spend $150 or more to use SAVE20."). */
export function useCodeProblemText() {
  const { t, formatMoney } = useI18n();
  return useCallback(
    ({
      code,
      problem,
      minSubtotal,
    }: {
      code: string;
      problem: CodeProblem;
      minSubtotal?: number;
    }) =>
      problem === "minimum"
        ? t("cart.promo.problem.minimum", { code, amount: formatMoney(minSubtotal ?? 0) })
        : t(`cart.promo.problem.${problem}`, { code }),
    [t, formatMoney]
  );
}
