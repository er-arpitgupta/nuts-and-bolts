import { useId, useState, type FormEvent } from "react";
import { BellRing } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, toast } from "@nb/ui";
import { isValidEmail } from "@nb/commerce/account";
import { useAlertStore, usePendingAlert, watchedPrice } from "@/entities/alert";
import { track } from "@/entities/analytics";
import type { RetailProduct } from "@/entities/product";
import { displayToUsd, useAlertOwner, useGuestAlertEmail, usdToDisplay } from "./model";

/**
 * "Price alert": the shopper picks a target price (today's price = any drop) and is told when the
 * product costs less. Pressed while an alert is set; the dialog then updates or removes it.
 */
export function PriceAlertButton({
  product,
  variantId,
  price,
  className,
}: {
  product: RetailProduct;
  variantId: string | null;
  /** Today's price (USD). */
  price: number;
  className?: string;
}) {
  const { t, formatMoney, currency } = useI18n();
  const owner = useAlertOwner();
  const id = useId();
  const pending = usePendingAlert({ type: "price_drop", productId: product.id, variantId }, owner);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ target?: string; email?: string }>({});
  const isCustomer = owner.customerId !== null;

  const show = () => {
    setTarget(String(usdToDisplay(pending ? watchedPrice(pending) : price, currency)));
    setEmail(owner.email ?? "");
    setErrors({});
    setOpen(true);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const targetUsd = displayToUsd(target, currency);
    const next: typeof errors = {};
    // A cent of slack: amounts are rounded in the display currency.
    if (targetUsd === null || targetUsd > price + 0.01)
      next.target = t("alerts.price.invalid", { max: formatMoney(price) });
    if (!isCustomer && !isValidEmail(email)) next.email = t("validation.email");
    setErrors(next);
    if (next.target || next.email || targetUsd === null) return;
    const address = isCustomer ? owner.email : email.trim().toLowerCase();
    if (!isCustomer && address) useGuestAlertEmail.getState().setEmail(address);
    const anyDrop = targetUsd >= price - 0.01;
    useAlertStore.getState().add({
      type: "price_drop",
      productId: product.id,
      variantId,
      customerId: owner.customerId,
      email: address,
      targetPrice: anyDrop ? null : targetUsd,
      priceAtCreation: price,
    });
    track("generate_lead", { type: "price_drop", productId: product.id });
    toast.success(t("alerts.price.saved"), {
      description: anyDrop
        ? t("alerts.price.savedAnyDrop")
        : t("alerts.price.savedBody", { price: formatMoney(targetUsd) }),
    });
    setOpen(false);
  };

  return (
    <>
      <Button
        variant="ghost"
        onClick={show}
        aria-pressed={Boolean(pending)}
        aria-haspopup="dialog"
        className={cn(pending ? "text-primary" : "text-fg-muted", className)}
        icon={<BellRing aria-hidden="true" className={cn(pending && "fill-current")} />}
      >
        {pending ? t("alerts.price.buttonActive") : t("alerts.price.button")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title={t("alerts.price.title")}
        description={t("alerts.price.body", { name: product.title })}
        footer={
          <>
            {pending && (
              <Button
                variant="ghost"
                className="me-auto text-danger"
                onClick={() => {
                  useAlertStore.getState().remove(pending.id);
                  toast.info(t("alerts.cancelled"));
                  setOpen(false);
                }}
              >
                {t("alerts.price.remove")}
              </Button>
            )}
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form={`${id}-form`}>
              {t("alerts.price.save")}
            </Button>
          </>
        }
      >
        <form id={`${id}-form`} onSubmit={save} noValidate className="flex flex-col gap-4">
          <p className="text-sm text-fg">
            {t("alerts.price.current", { price: formatMoney(price) })}
          </p>
          <Field
            label={t("alerts.price.target", { currency })}
            hint={t("alerts.price.targetHint")}
            error={errors.target}
            required
          >
            <Input
              type="text"
              inputMode="decimal"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            />
          </Field>
          {!isCustomer && (
            <Field label={t("alerts.email")} error={errors.email} required>
              <Input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
          )}
        </form>
      </Dialog>
    </>
  );
}
