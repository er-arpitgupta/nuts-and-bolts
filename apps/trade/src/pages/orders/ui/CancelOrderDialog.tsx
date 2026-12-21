import { useState } from "react";
import { useI18n } from "@nb/platform/i18n";
import { ConfirmDialog, Field, Textarea, toast } from "@nb/ui";
import { cancelOrder, type Order } from "@/entities/order";
import { useCurrentUser } from "@/entities/user";

/** Confirmation before cancelling an order, with an optional reason for the history. */
export function CancelOrderDialog({
  open,
  order,
  onClose,
}: {
  open: boolean;
  order: Order;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) setReason("");
  }

  const confirm = async () => {
    if (!user) return;
    setBusy(true);
    const result = await cancelOrder(user, order.id, reason);
    setBusy(false);
    if (!result.ok) {
      toast.error(t(result.error));
      return;
    }
    toast.success(t("orders.cancel.done", { number: order.number }));
    onClose();
  };

  return (
    <ConfirmDialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      onConfirm={() => void confirm()}
      loading={busy}
      title={t("orders.cancel.title", { number: order.number })}
      description={t("orders.cancel.body")}
      confirmLabel={t("orders.cancel.confirm")}
    >
      <Field
        label={t("orders.cancel.reason")}
        hint={t("orders.cancel.reasonHint")}
        className="mt-4"
      >
        <Textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          maxLength={500}
        />
      </Field>
    </ConfirmDialog>
  );
}
