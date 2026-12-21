import { useMemo, useState } from "react";
import { SUPPORT_EMAIL, SUPPORT_PHONE } from "@nb/platform/config/env";
import { useI18n, type TranslationValues } from "@nb/platform/i18n";
import { RETURN_WINDOW_DAYS } from "@/entities/order";
import { freeShippingThreshold, usePromotions } from "@/entities/promotion";
import { GIFT_CARD_VALIDITY_YEARS, type HelpValues } from "../model/help";
import { DELIVERY_PRICES, type PolicyValues } from "../model/policies";

/** Free delivery from this subtotal when no live free-delivery promotion says otherwise. */
const DEFAULT_FREE_DELIVERY_FROM = 75;
/** Budget of the "gifts under …" journal post (USD). */
const GIFT_GUIDE_BUDGET = 50;

/** The free-delivery threshold of the live promotions (fixed for the component's lifetime). */
function useFreeDeliveryThreshold(): number {
  const promotions = usePromotions();
  const [now] = useState(() => Date.now());
  return freeShippingThreshold(promotions, now) ?? DEFAULT_FREE_DELIVERY_FROM;
}

/** Placeholders of the help answers, formatted for the visitor's language and currency. */
export function useHelpValues(): HelpValues {
  const { formatMoney } = useI18n();
  const threshold = useFreeDeliveryThreshold();
  return useMemo(
    () => ({
      threshold: formatMoney(threshold),
      days: RETURN_WINDOW_DAYS,
      years: GIFT_CARD_VALIDITY_YEARS,
    }),
    [formatMoney, threshold]
  );
}

/** Placeholders of the policy pages (the same rules as checkout, returns and gift cards). */
export function usePolicyValues(): PolicyValues {
  const { formatMoney } = useI18n();
  const help = useHelpValues();
  return useMemo(
    () => ({
      ...help,
      standard: formatMoney(DELIVERY_PRICES.standard),
      express: formatMoney(DELIVERY_PRICES.express),
      email: SUPPORT_EMAIL,
      phone: SUPPORT_PHONE,
    }),
    [help, formatMoney]
  );
}

/** Placeholders of the journal posts (amounts in the visitor's currency). */
export function useJournalValues(): TranslationValues {
  const { formatMoney } = useI18n();
  const help = useHelpValues();
  return useMemo(
    () => ({ ...help, amount: formatMoney(GIFT_GUIDE_BUDGET, { compact: true }) }),
    [help, formatMoney]
  );
}
