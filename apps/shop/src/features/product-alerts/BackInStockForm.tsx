import { useId, useState, type FormEvent } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Input, toast } from "@nb/ui";
import { isValidEmail } from "@nb/commerce/account";
import { useAlertStore, usePendingAlert } from "@/entities/alert";
import { track } from "@/entities/analytics";
import type { RetailProduct } from "@/entities/product";
import { useAlertOwner, useGuestAlertEmail } from "./model";

/**
 * Shown instead of "Add to cart" when the product (or the chosen colour/size) is sold out: one tap
 * for customers, an e-mail address for guests. Once set, it confirms the alert and offers to
 * cancel it.
 */
export function BackInStockForm({
  product,
  variantId,
  variantLabel,
  price,
}: {
  product: RetailProduct;
  variantId: string | null;
  variantLabel: string | null;
  price: number;
}) {
  const { t } = useI18n();
  const owner = useAlertOwner();
  const id = useId();
  const pending = usePendingAlert(
    { type: "back_in_stock", productId: product.id, variantId },
    owner
  );
  const [email, setEmail] = useState(owner.email ?? "");
  const [invalid, setInvalid] = useState(false);
  const isCustomer = owner.customerId !== null;

  const subscribe = (event: FormEvent) => {
    event.preventDefault();
    const address = isCustomer ? owner.email : email.trim();
    if (!isCustomer && !isValidEmail(address)) {
      setInvalid(true);
      return;
    }
    if (!isCustomer) useGuestAlertEmail.getState().setEmail(address!.toLowerCase());
    useAlertStore.getState().add({
      type: "back_in_stock",
      productId: product.id,
      variantId,
      customerId: owner.customerId,
      email: address,
      targetPrice: null,
      priceAtCreation: price,
    });
    track("generate_lead", { type: "back_in_stock", productId: product.id });
    toast.success(t("alerts.created"), { description: t("alerts.backInStock.toast") });
  };

  if (pending)
    return (
      <div
        className="flex animate-fade-in items-start gap-3 rounded-xl border border-success/25 bg-success-soft p-3.5 text-sm"
        role="status"
      >
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-fg">
            {pending.email && !isCustomer
              ? t("alerts.backInStock.subscribed", { email: pending.email })
              : t("alerts.backInStock.subscribedCustomer")}
          </p>
          <button
            type="button"
            className="mt-1 cursor-pointer text-sm font-medium text-primary hover:underline"
            onClick={() => {
              useAlertStore.getState().remove(pending.id);
              toast.info(t("alerts.cancelled"));
            }}
          >
            {t("alerts.cancel")}
          </button>
        </div>
      </div>
    );

  return (
    <form
      onSubmit={subscribe}
      noValidate
      className="flex flex-col gap-3 rounded-xl border border-border bg-surface-2/60 p-4"
      aria-labelledby={`${id}-title`}
    >
      <div>
        <p id={`${id}-title`} className="font-semibold text-fg">
          {variantLabel
            ? t("alerts.backInStock.variantTitle", { variant: variantLabel })
            : t("alerts.backInStock.title")}
        </p>
        <p className="mt-0.5 text-sm text-fg-muted">{t("alerts.backInStock.body")}</p>
      </div>
      {!isCustomer && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-email`} className="text-sm font-medium text-fg">
            {t("alerts.email")}
          </label>
          <Input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setInvalid(false);
            }}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
          />
          {invalid && (
            <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
              {t("validation.email")}
            </p>
          )}
        </div>
      )}
      <Button type="submit" size="lg" icon={<BellRing aria-hidden="true" />}>
        {t("alerts.backInStock.submit")}
      </Button>
    </form>
  );
}
