import { useMemo } from "react";
import { useI18n } from "@nb/platform/i18n";
import { HelpCenter } from "@nb/commerce/help";
import { FREE_SHIPPING_THRESHOLD } from "@/entities/cart";
import { HELP_CONFIG } from "./model/topics";

export default function HelpPage() {
  const { formatMoney } = useI18n();
  const values = useMemo(
    () => ({ threshold: formatMoney(FREE_SHIPPING_THRESHOLD) }),
    [formatMoney]
  );
  return <HelpCenter config={HELP_CONFIG} values={values} />;
}
