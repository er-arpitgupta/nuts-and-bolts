import type { Ref } from "react";
import { Store, Truck, Zap, CalendarClock } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { countryName, type Address } from "@nb/commerce/account";
import { BRANCHES, formatHours, isOpenNow } from "@nb/commerce/location";
import { Badge, Checkbox } from "@nb/ui";
import {
  DELIVERY_WINDOWS,
  SHIPPING_METHODS,
  deliveryEstimate,
  parseDay,
  pickupReadyAt,
  shippingCost,
  type CartItem,
} from "@/entities/cart";
import type { Customer } from "@/entities/customer";
import type { FulfilmentMethod } from "@/entities/order";
import { fieldId, type CheckoutDraft, type DraftErrors } from "../model/draft";
import { missingAtBranch } from "../model/pickup";
import { AddressForm } from "./AddressForm";
import { ChoiceGroup, RadioCard } from "@/widgets/choice-cards/ChoiceCards";
import { StepSection } from "./CheckoutParts";

const METHOD_ICON: Record<FulfilmentMethod, typeof Truck> = {
  standard: Truck,
  express: Zap,
  next_day: CalendarClock,
  click_collect: Store,
};

function AddressLines({ address }: { address: Address }) {
  const { locale } = useI18n();
  const cityLine = [address.city, [address.region, address.postalCode].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");
  return (
    <span className="block text-sm leading-6 text-fg-muted">
      <span className="block font-medium text-fg">{address.name}</span>
      <span className="block">{[address.line1, address.line2].filter(Boolean).join(", ")}</span>
      <span className="block">
        {[cityLine, countryName(address.country, locale)].filter(Boolean).join(" · ")}
      </span>
    </span>
  );
}

export function DeliveryStep({
  draft,
  update,
  errors,
  customer,
  items,
  freeShipping,
  threshold,
  now,
  slotDates,
  releaseDate,
  headingRef,
}: {
  draft: CheckoutDraft;
  update: (patch: Partial<CheckoutDraft>) => void;
  errors: DraftErrors;
  customer: Customer | null;
  items: readonly CartItem[];
  freeShipping: boolean;
  threshold: number | null;
  now: Date;
  slotDates: readonly string[];
  releaseDate: string | null;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const { t, formatMoney, formatDate, formatDateTime, locale } = useI18n();
  const error = (key: string) => (errors[key] ? t(errors[key]!) : undefined);
  const saved = customer?.addresses ?? [];
  const pickup = draft.method === "click_collect";
  const dayFormat = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const methodHint = (id: FulfilmentMethod) => {
    if (id === "click_collect") return t("checkout.delivery.pickupHint");
    if (id === "next_day") return t("checkout.delivery.nextDay");
    const estimate = deliveryEstimate(id, now, { releaseDate });
    return t("checkout.delivery.arrives", {
      from: formatDate(estimate.from),
      to: formatDate(estimate.to),
    });
  };

  return (
    <>
      <StepSection title={t("checkout.delivery.title")} headingRef={headingRef}>
        {releaseDate && (
          <p className="mb-4 text-sm text-fg-muted">
            {t("checkout.delivery.preorder", { date: formatDate(releaseDate) })}
          </p>
        )}
        <ChoiceGroup
          legend={t("checkout.delivery.methodLabel")}
          legendHidden
          id={fieldId("method")}
        >
          {SHIPPING_METHODS.map((method) => {
            const Icon = METHOD_ICON[method.id];
            const cost = shippingCost(method.id, freeShipping);
            return (
              <RadioCard
                key={method.id}
                name="checkout-method"
                value={method.id}
                checked={draft.method === method.id}
                onChange={() => update({ method: method.id })}
                aside={
                  cost > 0 ? (
                    formatMoney(cost)
                  ) : (
                    <span className="text-success">{t("common.free")}</span>
                  )
                }
              >
                <span className="flex items-center gap-2 font-medium text-fg">
                  <Icon className="size-4 text-fg-subtle" aria-hidden="true" />
                  {t(`orders.fulfilment.${method.id}`)}
                </span>
                <span className="mt-0.5 block text-sm text-fg-muted">{methodHint(method.id)}</span>
                {method.freeShippingEligible && threshold !== null && !freeShipping && (
                  <span className="mt-0.5 block text-xs text-fg-subtle">
                    {t("checkout.delivery.freeOver", { amount: formatMoney(threshold) })}
                  </span>
                )}
              </RadioCard>
            );
          })}
        </ChoiceGroup>
      </StepSection>

      {draft.method === "next_day" && (
        <StepSection title={t("orders.fulfilment.next_day")}>
          <div className="flex flex-col gap-5">
            <ChoiceGroup
              legend={t("checkout.slot.date")}
              id={fieldId("slotDate")}
              error={error("slotDate")}
              className="grid-cols-3 sm:grid-cols-5"
            >
              {slotDates.map((date) => (
                <label
                  key={date}
                  className="flex cursor-pointer flex-col items-center gap-0.5 rounded-xl border border-border bg-surface px-2 py-3 text-center text-sm transition-colors hover:border-border-strong has-checked:border-primary has-checked:bg-primary-soft/50 has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input
                    type="radio"
                    name="checkout-slot-date"
                    value={date}
                    checked={draft.slotDate === date}
                    onChange={() => update({ slotDate: date })}
                    className="sr-only"
                  />
                  <span className="font-medium text-fg">{dayFormat.format(parseDay(date))}</span>
                </label>
              ))}
            </ChoiceGroup>
            <ChoiceGroup
              legend={t("checkout.slot.window")}
              id={fieldId("slotWindow")}
              error={error("slotWindow")}
              className="sm:grid-cols-3"
            >
              {DELIVERY_WINDOWS.map((window) => (
                <RadioCard
                  key={window}
                  name="checkout-slot-window"
                  value={window}
                  checked={draft.slotWindow === window}
                  onChange={() => update({ slotWindow: window })}
                  className="p-3"
                >
                  <span className="font-medium text-fg tabular-nums">
                    {formatHours(window, locale)}
                  </span>
                </RadioCard>
              ))}
            </ChoiceGroup>
          </div>
        </StepSection>
      )}

      {pickup && (
        <StepSection title={t("checkout.store.title")}>
          <ChoiceGroup
            legend={t("checkout.store.title")}
            legendHidden
            id={fieldId("storeId")}
            error={error("storeId")}
            className="sm:grid-cols-2"
          >
            {BRANCHES.map((branch) => {
              const open = isOpenNow(branch, now);
              const today = formatHours(branch.hours[now.getDay()], locale);
              const missing = missingAtBranch(items, branch.id);
              const ready = pickupReadyAt(branch, now, { transfer: missing > 0 });
              return (
                <RadioCard
                  key={branch.id}
                  name="checkout-store"
                  value={branch.id}
                  checked={draft.storeId === branch.id}
                  onChange={() => update({ storeId: branch.id })}
                >
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-fg">{branch.name}</span>
                    <Badge tone={open ? "success" : "neutral"} dot>
                      {open ? t("contact.branches.open") : t("contact.branches.closed")}
                    </Badge>
                  </span>
                  <span className="mt-0.5 block text-sm text-fg-muted">
                    {branch.line1}, {branch.city}
                  </span>
                  <span className="block text-xs text-fg-subtle">
                    {today
                      ? t("contact.branches.today", { hours: today })
                      : t("contact.branches.closedToday")}
                  </span>
                  <span
                    className={cn(
                      "mt-1.5 block text-xs font-medium",
                      missing ? "text-warning" : "text-success"
                    )}
                  >
                    {missing
                      ? t("checkout.store.transfer", {
                          count: missing,
                          date: formatDateTime(ready),
                        })
                      : t("checkout.store.inStock", { date: formatDateTime(ready) })}
                  </span>
                </RadioCard>
              );
            })}
          </ChoiceGroup>
        </StepSection>
      )}

      <StepSection
        title={pickup ? t("checkout.address.billingTitle") : t("checkout.address.title")}
        description={pickup ? t("checkout.address.billingHint") : undefined}
      >
        <div className="flex flex-col gap-4">
          {saved.length > 0 && (
            <ChoiceGroup
              legend={t("checkout.address.savedLabel")}
              id={fieldId("addressId")}
              error={error("addressId")}
              className="sm:grid-cols-2"
            >
              {saved.map((address) => (
                <RadioCard
                  key={address.id}
                  name="checkout-address"
                  value={address.id}
                  checked={draft.addressId === address.id}
                  onChange={() => update({ addressId: address.id })}
                >
                  <span className="mb-1 flex items-center gap-2">
                    <span className="text-sm font-semibold text-fg">
                      {address.label || t("account.addresses.untitled")}
                    </span>
                    {customer?.defaultAddressId === address.id && (
                      <Badge tone="primary">{t("checkout.address.default")}</Badge>
                    )}
                  </span>
                  <AddressLines address={address} />
                </RadioCard>
              ))}
              <RadioCard
                name="checkout-address"
                value="new"
                checked={draft.addressId === null}
                onChange={() => update({ addressId: null })}
              >
                <span className="font-medium text-fg">{t("checkout.address.new")}</span>
              </RadioCard>
            </ChoiceGroup>
          )}
          {draft.addressId === null && (
            <div className="animate-fade-in">
              <AddressForm
                value={draft.address}
                onChange={(address) => update({ address })}
                errors={errors}
              />
              {customer && (
                <Checkbox
                  className="mt-4"
                  checked={draft.saveAddress}
                  onChange={(event) => update({ saveAddress: event.target.checked })}
                  label={t("checkout.address.save")}
                />
              )}
            </div>
          )}
        </div>
      </StepSection>
    </>
  );
}
