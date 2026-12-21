import { Link } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { orderUnits, type Order } from "@/entities/order";

/** Order number linking to the order page (the real link of a clickable table row). */
export function OrderNumberLink({ order }: { order: Pick<Order, "number"> }) {
  return (
    <Link
      to={`/account/orders/${order.number}`}
      className="font-medium whitespace-nowrap text-primary hover:underline"
    >
      {order.number}
    </Link>
  );
}

/** "3 items" with the unit count underneath. */
export function OrderItemsCell({ order }: { order: Order }) {
  const { t } = useI18n();
  return (
    <span className="flex flex-col leading-tight whitespace-nowrap">
      <span>{t("common.items", { count: order.lines.length })}</span>
      <span className="text-xs text-fg-subtle">
        {t("common.units", { count: orderUnits(order) })}
      </span>
    </span>
  );
}

export function PoCell({ po }: { po: string }) {
  const { t } = useI18n();
  return po ? (
    <span className="font-mono text-xs">{po}</span>
  ) : (
    <span className="text-fg-subtle">{t("common.na")}</span>
  );
}
