import { Ban, Check, MessageSquare, Package, RotateCcw, Store, Truck, Wallet } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Timeline } from "@nb/ui";
import type { Order, OrderEvent } from "@/entities/order";

const ICON: Partial<Record<OrderEvent["type"], typeof Check>> = {
  shipped: Truck,
  out_for_delivery: Truck,
  tracking_added: Truck,
  processing: Package,
  ready_for_pickup: Store,
  collected: Store,
  cancelled: Ban,
  return_requested: RotateCcw,
  return_approved: RotateCcw,
  return_rejected: RotateCcw,
  returned: RotateCcw,
  partially_returned: RotateCcw,
  refund_issued: Wallet,
  note: MessageSquare,
};

const TONE: Partial<
  Record<OrderEvent["type"], "primary" | "success" | "warning" | "danger" | "neutral">
> = {
  delivered: "success",
  collected: "success",
  refund_issued: "success",
  cancelled: "danger",
  return_rejected: "danger",
  return_requested: "warning",
  confirmed: "primary",
};

/** Everything that happened to the order, newest first. */
export function OrderTimeline({ order }: { order: Pick<Order, "events"> }) {
  const { t, tOr, formatDateTime } = useI18n();
  const events = [...order.events].reverse();
  return (
    <Timeline
      items={events.map((event, index) => {
        const Icon = ICON[event.type] ?? Check;
        const by =
          event.by === "customer"
            ? t("orders.event.byCustomer")
            : event.by === "operator"
              ? t("orders.event.byOperator")
              : null;
        return {
          id: `${event.type}-${event.at}-${index}`,
          title: t(`orders.event.${event.type}`),
          meta: (
            <>
              <time dateTime={event.at}>{formatDateTime(event.at)}</time>
              {by && <> · {by}</>}
            </>
          ),
          body:
            (event.type === "cancelled" && event.note
              ? tOr(`orders.cancel.reason.${event.note}`, event.note)
              : event.note) || undefined,
          icon: <Icon />,
          tone: TONE[event.type] ?? "neutral",
        };
      })}
    />
  );
}
