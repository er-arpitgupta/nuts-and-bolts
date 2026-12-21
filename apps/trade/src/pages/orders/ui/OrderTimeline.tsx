import type { ReactNode } from "react";
import {
  Ban,
  CheckCircle2,
  Hourglass,
  MessageSquare,
  PackageCheck,
  ShoppingCart,
  Truck,
  XCircle,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Card, CardBody, CardHeader, Timeline } from "@nb/ui";
import type { Order, OrderEventType } from "@/entities/order";
import { pastReference } from "../model/useNow";

const EVENT_STYLE: Record<
  OrderEventType,
  { icon: ReactNode; tone: "primary" | "success" | "warning" | "danger" | "neutral" }
> = {
  placed: { icon: <ShoppingCart />, tone: "primary" },
  approval_requested: { icon: <Hourglass />, tone: "warning" },
  approved: { icon: <CheckCircle2 />, tone: "success" },
  rejected: { icon: <XCircle />, tone: "danger" },
  shipped: { icon: <Truck />, tone: "primary" },
  delivered: { icon: <PackageCheck />, tone: "success" },
  cancelled: { icon: <Ban />, tone: "neutral" },
  note: { icon: <MessageSquare />, tone: "neutral" },
};

/** Order history, newest first, with relative times (exact time on hover and for screen readers). */
export function OrderTimeline({ order, now }: { order: Order; now: Date }) {
  const { t, formatRelative, formatDateTime } = useI18n();
  const events = order.events.map((event, index) => ({ event, index })).reverse();

  return (
    <Card className="print:break-inside-avoid print:shadow-none">
      <CardHeader title={t("orders.timeline.title")} />
      <CardBody>
        <Timeline
          items={events.map(({ event, index }) => ({
            id: `${index}-${event.type}`,
            title: t(`orders.event.${event.type}`, { name: event.by }),
            meta: (
              <time dateTime={event.at} title={formatDateTime(event.at)}>
                {formatRelative(event.at, pastReference(event.at, now))}
                <span className="sr-only"> ({formatDateTime(event.at)})</span>
              </time>
            ),
            body: event.note ? <p className="whitespace-pre-line">{event.note}</p> : undefined,
            icon: EVENT_STYLE[event.type].icon,
            tone: EVENT_STYLE[event.type].tone,
          }))}
        />
      </CardBody>
    </Card>
  );
}
