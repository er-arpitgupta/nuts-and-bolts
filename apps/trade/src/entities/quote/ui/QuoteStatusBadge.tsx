import { useI18n } from "@nb/platform/i18n";
import { Badge, type Tone } from "@nb/ui";
import { quoteStatus, type Quote, type QuoteStatus } from "../model/quote";

const TONE: Record<QuoteStatus, Tone> = {
  requested: "warning",
  quoted: "primary",
  accepted: "success",
  declined: "danger",
  expired: "neutral",
  cancelled: "neutral",
};

export function QuoteStatusBadge({ quote, status }: { quote?: Quote; status?: QuoteStatus }) {
  const { t } = useI18n();
  const value = status ?? (quote ? quoteStatus(quote) : "requested");
  return (
    <Badge tone={TONE[value]} dot>
      {t(`quotes.status.${value}`)}
    </Badge>
  );
}
