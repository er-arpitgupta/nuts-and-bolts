import { HelpCenter } from "@nb/commerce/help";
import { SHOP_HELP, useHelpValues } from "@/entities/content";

/** Help centre: Shop topics and answers (free-delivery threshold and return window filled in). */
export default function HelpPage() {
  const values = useHelpValues();
  return <HelpCenter config={SHOP_HELP} values={values} />;
}
