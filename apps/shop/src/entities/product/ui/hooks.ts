import { useCallback, useState } from "react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { flashSaleFor, usePromotions } from "@/entities/promotion";
import type { RetailProduct } from "../model/types";

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Today's price of a product: the markdown price minus any live flash sale. `compareAt` is the
 * price it is reduced from (null when not reduced). `now` is fixed for the component's lifetime.
 */
export function useLivePrice(
  product: Pick<RetailProduct, "id" | "category" | "price" | "compareAtPrice">
) {
  const promotions = usePromotions();
  const [now] = useState(() => Date.now());
  const flash = flashSaleFor(product, promotions, now);
  const price = flash ? round2(product.price * (1 - flash.value / 100)) : product.price;
  const reference = product.compareAtPrice ?? product.price;
  const compareAt = reference > price ? reference : null;
  const percent = compareAt ? Math.round((1 - price / compareAt) * 100) : 0;
  return { price, compareAt, percent, flash };
}

/** Translated colour name (falls back to the id). */
export function useColorLabel() {
  const { tOr } = useI18n();
  return useCallback((id: string) => tOr(`color.${id}` as MessageKey, id), [tOr]);
}
