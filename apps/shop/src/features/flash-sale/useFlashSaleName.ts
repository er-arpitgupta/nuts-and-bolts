import { useCallback } from "react";
import { useI18n } from "@nb/platform/i18n";
import type { Promotion } from "@/entities/promotion";
import { useCategoryLabel } from "@/entities/product";

/** Customer-facing name of a flash sale ("Smartphones: 20% off"); the back-office name stays internal. */
export function useFlashSaleName() {
  const { t, formatList, formatPercent } = useI18n();
  const categoryLabel = useCategoryLabel();
  return useCallback(
    (promotion: Pick<Promotion, "categories" | "productIds" | "value">) => {
      const scope = promotion.categories.length
        ? formatList(promotion.categories.map(categoryLabel))
        : t("collections.flash.selected");
      return t("collections.flash.name", { scope, percent: formatPercent(promotion.value / 100) });
    },
    [t, formatList, formatPercent, categoryLabel]
  );
}
