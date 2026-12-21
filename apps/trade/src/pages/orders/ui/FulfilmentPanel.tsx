import { useState } from "react";
import { PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Card, CardBody, CardHeader } from "@nb/ui";
import { canFulfilOrder, type Order } from "@/entities/order";
import { useCurrentUser } from "@/entities/user";
import type { FulfilmentAction } from "../model/fulfilment";
import { FulfilmentDialog } from "./FulfilmentDialog";

/** Store operator panel on the order page: ship (with tracking) and confirm delivery. */
export function FulfilmentPanel({ order }: { order: Order }) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const [action, setAction] = useState<FulfilmentAction>("ship");
  const [open, setOpen] = useState(false);
  if (!user?.isSuperAdmin) return null;

  const fulfillable = canFulfilOrder(order, user);
  const start = (next: FulfilmentAction) => {
    setAction(next);
    setOpen(true);
  };

  return (
    <Card className="border-accent/40 print:hidden">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-accent" aria-hidden="true" />
            {t("orders.fulfil.title")}
          </span>
        }
        description={t("orders.fulfil.description")}
      />
      <CardBody className="flex flex-col gap-2">
        {fulfillable ? (
          <>
            <Button
              icon={<Truck />}
              disabled={order.status !== "processing"}
              onClick={() => start("ship")}
            >
              {t("orders.fulfil.markShipped")}
            </Button>
            <Button
              variant="secondary"
              icon={<PackageCheck />}
              disabled={order.status !== "shipped"}
              onClick={() => start("deliver")}
            >
              {t("orders.fulfil.markDelivered")}
            </Button>
          </>
        ) : (
          <p className="text-sm text-fg-muted">
            {order.status === "pending_approval"
              ? t("orders.fulfil.waiting")
              : order.status === "delivered"
                ? t("orders.fulfil.done")
                : t("orders.fulfil.closed", { status: t(`orders.status.${order.status}`) })}
          </p>
        )}
      </CardBody>
      <FulfilmentDialog open={open} order={order} action={action} onClose={() => setOpen(false)} />
    </Card>
  );
}
