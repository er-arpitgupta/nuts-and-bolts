import { useId, useState, type FormEvent } from "react";
import { Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Input } from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import type { RetailProduct } from "@/entities/product";
import { freeShippingThreshold, usePromotions } from "@/entities/promotion";
import { deliveryEstimate, normalizePostcode } from "./model/estimate";
import { useDeliveryPostcode } from "./model/store";

/**
 * "Arrives Mon, Dec 21 – Wed, Dec 23" for the shopper's postcode (saved on the device; signed-in
 * customers start with their default address), plus the free-delivery threshold.
 */
export function DeliveryEstimate({ product, price }: { product: RetailProduct; price: number }) {
  const { t, locale, formatMoney } = useI18n();
  const customer = useCurrentCustomer();
  const promotions = usePromotions();
  const saved = useDeliveryPostcode((state) => state.postcode);
  const setSaved = useDeliveryPostcode((state) => state.setPostcode);
  const [now] = useState(() => Date.now());
  const fallback =
    customer?.addresses.find((address) => address.id === customer.defaultAddressId)?.postalCode ??
    "";
  const postcode = normalizePostcode(saved || fallback);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const errorId = useId();
  const threshold = freeShippingThreshold(promotions, now);
  const day = new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric" });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = normalizePostcode(draft);
    setInvalid(!value);
    if (!value) return;
    setSaved(value);
    setEditing(false);
  };

  const estimate = postcode
    ? deliveryEstimate({
        leadTime: product.leadTime,
        postcode,
        now: new Date(now),
        preorderDate: product.preorderDate,
      })
    : null;

  return (
    <div className="flex items-start gap-3">
      <Truck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium text-fg">{t("product.delivery.title")}</p>
        {estimate && postcode && !editing ? (
          <div aria-live="polite">
            <p className="mt-0.5 text-fg">
              {t("product.delivery.arrives", {
                from: day.format(estimate.from),
                to: day.format(estimate.to),
              })}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-fg-muted">
              {t("product.delivery.to", { postcode })}
              <button
                type="button"
                onClick={() => {
                  setDraft(postcode);
                  setInvalid(false);
                  setEditing(true);
                }}
                className="cursor-pointer font-medium text-primary hover:underline"
                aria-label={t("product.delivery.changeNamed", { postcode })}
              >
                {t("product.delivery.change")}
              </button>
            </p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-1.5 flex flex-col gap-1.5">
            <p className="text-fg-muted">{t("product.delivery.prompt")}</p>
            <div className="flex gap-2">
              <Input
                inputSize="sm"
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setInvalid(false);
                }}
                aria-label={t("product.delivery.postcode")}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? errorId : undefined}
                placeholder={t("product.delivery.postcode")}
                autoComplete="postal-code"
                className="max-w-44"
              />
              <Button type="submit" size="sm" variant="secondary">
                {t("product.delivery.check")}
              </Button>
            </div>
            {invalid && (
              <p id={errorId} role="alert" className="text-xs font-medium text-danger">
                {t("product.delivery.invalid")}
              </p>
            )}
          </form>
        )}
        {threshold !== null && (
          <p className="mt-1 text-xs text-fg-subtle">
            {price >= threshold
              ? t("product.delivery.freeItem")
              : t("product.delivery.freeOver", { amount: formatMoney(threshold) })}
          </p>
        )}
      </div>
    </div>
  );
}
