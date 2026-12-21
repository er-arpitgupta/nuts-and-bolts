import { useId, useState } from "react";
import { PackageCheck, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, DescriptionList, Dialog, Field, Input, Select, toast } from "@nb/ui";
import { markDelivered, markShipped, type Order } from "@/entities/order";
import { useCurrentUser } from "@/entities/user";
import {
  CARRIERS,
  TRACKING_MAX_LENGTH,
  validateTracking,
  type FulfilmentAction,
} from "../model/fulfilment";

/**
 * Store operator dialog to mark an order as shipped (carrier + tracking number) or delivered.
 * Shared by the order detail page and the all-orders admin list.
 */
export function FulfilmentDialog({
  open,
  order,
  action,
  onClose,
}: {
  open: boolean;
  order: Order | null;
  action: FulfilmentAction;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const formId = useId();
  const [carrier, setCarrier] = useState("");
  const [number, setNumber] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setCarrier("");
      setNumber("");
      setSubmitted(false);
    }
  }

  const errors = submitted ? validateTracking(carrier, number) : {};
  const shipping = action === "ship";

  const submit = async () => {
    if (!order || !user) return;
    if (shipping) {
      setSubmitted(true);
      if (Object.keys(validateTracking(carrier, number)).length) return;
    }
    setBusy(true);
    const result = shipping
      ? await markShipped(user, order.id, { carrier, number })
      : await markDelivered(user, order.id);
    setBusy(false);
    if (!result.ok) {
      toast.error(t(result.error));
      return;
    }
    toast.success(
      t(shipping ? "orders.fulfil.shipped" : "orders.fulfil.delivered", { number: order.number })
    );
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      size="sm"
      title={t(shipping ? "orders.fulfil.shipTitle" : "orders.fulfil.deliverTitle", {
        number: order?.number ?? "",
      })}
      description={t(shipping ? "orders.fulfil.shipBody" : "orders.fulfil.deliverBody")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={busy}
            icon={shipping ? <Truck /> : <PackageCheck />}
          >
            {t(shipping ? "orders.fulfil.markShipped" : "orders.fulfil.markDelivered")}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-4"
      >
        {shipping && (
          <>
            <Field
              label={t("orders.fulfil.carrier")}
              required
              error={errors.carrier && t(errors.carrier)}
            >
              <Select
                value={carrier}
                onValueChange={setCarrier}
                placeholder={t("orders.fulfil.chooseCarrier")}
                options={CARRIERS.map((name) => ({ value: name, label: name }))}
              />
            </Field>
            <Field
              label={t("orders.fulfil.trackingNumber")}
              required
              error={errors.number && t(errors.number)}
            >
              <Input
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                maxLength={TRACKING_MAX_LENGTH + 10}
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
              />
            </Field>
          </>
        )}
        {!shipping && order && (
          <DescriptionList
            columns={2}
            items={[
              { term: t("orders.info.buyer"), details: order.buyerName },
              {
                term: t("orders.tracking.carrier"),
                details: order.tracking?.carrier ?? t("common.na"),
              },
              {
                term: t("orders.tracking.number"),
                details: (
                  <span className="font-mono text-xs">
                    {order.tracking?.number ?? t("common.na")}
                  </span>
                ),
              },
            ]}
          />
        )}
      </form>
    </Dialog>
  );
}
