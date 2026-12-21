import { useI18n } from "@nb/platform/i18n";
import { Badge } from "@nb/ui";
import { STATUS_TONE } from "../model/rules";
import type { OrderStatus } from "../model/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n();
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {t(`orders.status.${status}`)}
    </Badge>
  );
}
