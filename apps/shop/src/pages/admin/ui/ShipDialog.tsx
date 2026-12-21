import { useId, useState, type FormEvent } from "react";
import { Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Checkbox, Dialog, Field, Input, Select, toast } from "@nb/ui";
import type { Order } from "@/entities/order";
import {
  CARRIERS,
  TRACKING_MAX_LENGTH,
  addTracking,
  shipOrder,
  validateTracking,
} from "@/entities/order/model/admin";

/**
 * Ships an order with its carrier and tracking number (and notifies the customer), or only
 * records / corrects the tracking (`mode="tracking"`).
 */
export function ShipDialog({
  open,
  order,
  mode,
  onClose,
}: {
  open: boolean;
  order: Order;
  mode: "ship" | "tracking";
  onClose: () => void;
}) {
  const { t } = useI18n();
  const formId = useId();
  const [carrier, setCarrier] = useState(order.tracking?.carrier ?? "");
  const [number, setNumber] = useState(order.tracking?.number ?? "");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setCarrier(order.tracking?.carrier ?? "");
      setNumber(order.tracking?.number ?? "");
      setNotifyCustomer(true);
      setSubmitted(false);
    }
  }
  const errors = submitted ? validateTracking(carrier, number) : {};
  const shipping = mode === "ship";

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(validateTracking(carrier, number)).length) return;
    if (shipping) {
      const result = shipOrder(order.number, carrier, number, { notifyCustomer });
      if (!result.ok) return;
      toast.success(t("admin.ship.shipped", { number: order.number }), {
        description: result.notified ? t("admin.notified") : undefined,
      });
    } else {
      if (!addTracking(order.number, carrier, number)) return;
      toast.success(t("admin.ship.trackingSaved"));
    }
    onClose();
  };

  const numberError =
    errors.number === "format"
      ? t("admin.ship.formatError")
      : errors.number
        ? t(errors.number === "tooLong" ? "validation.tooLong" : "validation.required")
        : undefined;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={
        shipping ? t("admin.ship.title", { number: order.number }) : t("admin.ship.trackingTitle")
      }
      description={shipping ? t("admin.ship.body") : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            icon={shipping ? <Truck aria-hidden="true" /> : undefined}
          >
            {shipping ? t("admin.ship.submit") : t("admin.ship.saveTracking")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field
          label={t("admin.ship.carrier")}
          required
          error={errors.carrier ? t("validation.required") : undefined}
        >
          <Select
            value={carrier}
            onValueChange={setCarrier}
            placeholder={t("admin.ship.chooseCarrier")}
            options={CARRIERS.map((name) => ({ value: name, label: name }))}
          />
        </Field>
        <Field label={t("admin.ship.number")} required error={numberError}>
          <Input
            value={number}
            onChange={(event) => setNumber(event.target.value)}
            maxLength={TRACKING_MAX_LENGTH + 10}
            autoComplete="off"
            spellCheck={false}
            className="font-mono uppercase"
          />
        </Field>
        {shipping && (
          <Checkbox
            checked={notifyCustomer}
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
