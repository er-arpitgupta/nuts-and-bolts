import { useId, useState, type FormEvent } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Button, Checkbox, Dialog, Field, Textarea, toast } from "@nb/ui";
import type { Order, OrderStatus } from "@/entities/order";
import { statusNotification, updateOrderStatus } from "@/entities/order/model/admin";

/** Confirms moving an order to its next status, with an optional note and customer notification. */
export function StatusDialog({
  order,
  status,
  onClose,
}: {
  order: Order;
  /** The target status; null closes the dialog. */
  status: OrderStatus | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const formId = useId();
  const [note, setNote] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [previousStatus, setPreviousStatus] = useState(status);
  // Keep the last status while the dialog animates closed.
  const [shown, setShown] = useState(status);
  if (status !== previousStatus) {
    setPreviousStatus(status);
    if (status) {
      setShown(status);
      setNote("");
      setNotifyCustomer(true);
    }
  }
  const label = shown ? t(`orders.status.${shown}`) : "";
  const notifies = shown ? statusNotification(order, shown) !== null : false;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!shown) return;
    const result = updateOrderStatus(order.number, shown, { note, notifyCustomer });
    if (!result.ok) return;
    toast.success(t("admin.order.statusUpdated", { number: order.number, status: label }), {
      description: result.notified ? t("admin.notified") : undefined,
    });
    onClose();
  };

  return (
    <Dialog
      open={status !== null}
      onClose={onClose}
      size="sm"
      title={t("admin.order.statusTitle", { number: order.number, status: label })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={shown === "cancelled" ? "danger" : "primary"}
          >
            {t("admin.order.moveTo", { status: label })}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {shown === "cancelled" && <Alert tone="warning">{t("admin.order.cancelWarning")}</Alert>}
        <Field label={t("admin.order.statusNote")}>
          <Textarea
            rows={2}
            value={note}
            maxLength={500}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
        {notifies && (
          <Checkbox
            checked={notifyCustomer && Boolean(order.customerId)}
            onChange={(event) => setNotifyCustomer(event.target.checked)}
            label={t("admin.notifyCustomer")}
            description={order.customerId ? t("admin.notifyHint") : t("admin.notifyGuest")}
            disabled={!order.customerId}
          />
        )}
      </form>
    </Dialog>
  );
}
