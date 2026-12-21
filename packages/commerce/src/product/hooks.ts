import { useCallback } from "react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import type { Duration, LeadTime } from "./types";

export const productTransitionName = (id: number) => `product-image-${id}`;

/** Translated category name (falls back to the slug in words). */
export function useCategoryLabel() {
  const { tOr } = useI18n();
  return useCallback(
    (slug: string) =>
      tOr(
        `catalog.category.${slug}`,
        slug.replace(/-/g, " ").replace(/^\w/, (char) => char.toUpperCase())
      ),
    [tOr]
  );
}

/** Labels for lead times, warranties and return windows. */
export function useProductText() {
  const { t } = useI18n();
  const duration = (value: Duration) =>
    value.kind === "none"
      ? t("product.duration.none")
      : value.kind === "lifetime"
        ? t("product.duration.lifetime")
        : t(`product.duration.${value.unit}` as MessageKey, { count: value.value });
  return {
    leadTime: (value: LeadTime) => t(`product.leadTime.${value}` as MessageKey),
    duration,
    returns: (value: Duration) =>
      value.kind === "none"
        ? t("product.noReturns")
        : t("product.returnWindow", { duration: duration(value) }),
  };
}
