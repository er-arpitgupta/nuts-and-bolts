import { useState } from "react";
import { useI18n } from "@nb/platform/i18n";
import { ConfirmDialog, Field, Select, toast } from "@nb/ui";
import { useSubscriptionStore } from "@/entities/subscription";
import type { Order } from "@/entities/order";
import { cancelOrder } from "@/features/order-actions/order-actions";

const REASONS = ["changed_mind", "found_cheaper", "too_slow", "mistake", "other"] as const;
type Reason = (typeof REASONS)[number];

/** Asks why, then cancels the order and unwinds payments, points and subscriptions. */
export function CancelOrderDialog({
  order,
  open,
  onClose,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [reason, setReason] = useState<Reason | "">("");
  const [busy, setBusy] = useState(false);
  const subscriptions = useSubscriptionStore((state) =>
    state.subscriptions.some(
      (subscription) =>
        subscription.originOrderNumber === order.number && subscription.status !== "cancelled"
    )
  );

  const confirm = () => {
    setBusy(true);
    window.setTimeout(() => {
      const ok = cancelOrder(order.number, reason || undefined);
      setBusy(false);
      onClose();
      if (ok) toast.success(t("orders.cancel.done", { number: order.number }));
      else toast.error(t("orders.cancel.failed"));
    }, 400);
  };

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={confirm}
      loading={busy}
      title={t("orders.cancel.title", { number: order.number })}
      description={t("orders.cancel.body")}
      confirmLabel={t("orders.cancel.confirm")}
    >
      <div className="mt-4 flex flex-col gap-3">
        <Field label={t("orders.cancel.reason")} hint={t("orders.cancel.reasonHint")}>
          <Select<Reason | "">
            value={reason}
            onValueChange={setReason}
            placeholder={t("orders.cancel.reason")}
            options={REASONS.map((value) => ({ value, label: t(`orders.cancel.reason.${value}`) }))}
          />
        </Field>
        {(order.pointsEarned > 0 || order.pointsRedeemed > 0) && (
          <p className="text-xs text-fg-muted">{t("orders.cancel.points")}</p>
        )}
        {subscriptions && (
          <p className="text-xs text-fg-muted">{t("orders.cancel.subscriptions")}</p>
        )}
      </div>
    </ConfirmDialog>
  );
}
