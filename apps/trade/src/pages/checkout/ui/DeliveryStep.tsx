import { useId, type ReactNode } from "react";
import { MapPin, Store, Truck, Zap } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { toDateInputValue } from "@nb/platform/lib/date";
import { Badge, Field, Input, Money } from "@nb/ui";
import {
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_METHODS,
  shippingFee,
  type ShippingMethod,
} from "@/entities/cart";
import { formatBranchAddress, type Branch } from "@nb/commerce/location";
import type { Address } from "@/entities/user";
import type { CheckoutDraft, DraftErrors } from "../model/steps";
import { AddAddressCard, AddressLines, ChoiceGroup, RadioCard, StepSection } from "./RadioCard";

const METHOD_ICONS: Record<ShippingMethod, ReactNode> = {
  standard: <Truck aria-hidden="true" />,
  express: <Zap aria-hidden="true" />,
  pickup: <Store aria-hidden="true" />,
};

export function DeliveryStep({
  draft,
  update,
  errors,
  addresses,
  defaultShippingId,
  preferredBranchId,
  branches,
  estimates,
  subtotal,
  minDate,
  onAddAddress,
}: {
  draft: CheckoutDraft;
  update: (patch: Partial<CheckoutDraft>) => void;
  errors: DraftErrors;
  addresses: readonly Address[];
  defaultShippingId: string | null;
  preferredBranchId: string | null;
  branches: ReadonlyArray<{ branch: Branch; open: boolean }>;
  estimates: Record<ShippingMethod, Date>;
  subtotal: number;
  minDate: string;
  onAddAddress: () => void;
}) {
  const { t, formatDate, formatMoney } = useI18n();
  const id = useId();
  const pickup = draft.shippingMethod === "pickup";
  const estimate = estimates[draft.shippingMethod];
  const earlyRequest = Boolean(
    draft.requestedDate && !errors.requestedDate && draft.requestedDate < toDateInputValue(estimate)
  );

  return (
    <div className="flex flex-col gap-5">
      <StepSection title={t("checkout.delivery.methodTitle")} id={`${id}-method`}>
        <ChoiceGroup labelledBy={`${id}-method-title`} className="sm:grid-cols-3">
          {SHIPPING_METHODS.map((method) => {
            const fee = shippingFee(method, subtotal);
            return (
              <RadioCard
                key={method}
                name="shipping-method"
                value={method}
                checked={draft.shippingMethod === method}
                onChange={() => update({ shippingMethod: method })}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary-soft-fg [&_svg]:size-4">
                    {METHOD_ICONS[method]}
                  </span>
                  <span className="text-sm font-semibold text-fg tabular-nums">
                    {fee === 0 ? t("common.free") : <Money value={fee} />}
                  </span>
                </span>
                <span className="mt-2 block font-medium text-fg">
                  {t(`checkout.shippingMethod.${method}`)}
                </span>
                <span className="mt-1 block text-xs text-fg-muted">
                  {method === "standard"
                    ? t("checkout.shippingMethod.standardHint", {
                        amount: formatMoney(FREE_SHIPPING_THRESHOLD),
                      })
                    : t(`checkout.shippingMethod.${method}Hint`)}
                </span>
                <span className="mt-2 block text-xs font-medium text-success">
                  {method === "pickup"
                    ? t("checkout.delivery.readyFrom", { date: formatDate(estimates[method]) })
                    : t("checkout.delivery.arrivesBy", { date: formatDate(estimates[method]) })}
                </span>
              </RadioCard>
            );
          })}
        </ChoiceGroup>
      </StepSection>

      {pickup ? (
        <StepSection
          title={t("checkout.delivery.branchTitle")}
          description={t("checkout.delivery.branchHint")}
          id={`${id}-branch`}
        >
          <ChoiceGroup
            labelledBy={`${id}-branch-title`}
            error={errors.pickupBranchId && t(errors.pickupBranchId)}
            className="sm:grid-cols-2"
          >
            {branches.map(({ branch, open }) => (
              <RadioCard
                key={branch.id}
                name="pickup-branch"
                value={branch.id}
                checked={draft.pickupBranchId === branch.id}
                onChange={() => update({ pickupBranchId: branch.id })}
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-fg">{branch.name}</span>
                  {branch.id === preferredBranchId && (
                    <Badge tone="primary">{t("checkout.delivery.yourBranch")}</Badge>
                  )}
                  <Badge tone={open ? "success" : "neutral"} dot className="ms-auto">
                    {open ? t("checkout.delivery.openNow") : t("checkout.delivery.closedNow")}
                  </Badge>
                </span>
                <span className="mt-1 flex items-start gap-1.5 text-sm text-fg-muted">
                  <MapPin className="mt-1 size-3.5 shrink-0" aria-hidden="true" />
                  {formatBranchAddress(branch)}
                </span>
                <span className="mt-0.5 block text-xs text-fg-subtle tabular-nums">
                  {branch.phone}
                </span>
              </RadioCard>
            ))}
          </ChoiceGroup>
        </StepSection>
      ) : (
        <StepSection title={t("checkout.delivery.addressTitle")} id={`${id}-address`}>
          {addresses.length === 0 && (
            <p className="mb-3 text-sm text-fg-muted">{t("checkout.delivery.noAddresses")}</p>
          )}
          <ChoiceGroup
            labelledBy={`${id}-address-title`}
            error={errors.shippingAddressId && t(errors.shippingAddressId)}
            className="sm:grid-cols-2"
          >
            {addresses.map((address) => (
              <RadioCard
                key={address.id}
                name="shipping-address"
                value={address.id}
                checked={draft.shippingAddressId === address.id}
                onChange={() => update({ shippingAddressId: address.id })}
              >
                {(address.label || address.id === defaultShippingId) && (
                  <span className="mb-1 flex flex-wrap items-center gap-2">
                    {address.label && (
                      <span className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">
                        {address.label}
                      </span>
                    )}
                    {address.id === defaultShippingId && (
                      <Badge tone="primary">{t("checkout.delivery.default")}</Badge>
                    )}
                  </span>
                )}
                <AddressLines address={address} />
              </RadioCard>
            ))}
            <AddAddressCard onClick={onAddAddress} label={t("checkout.delivery.addAddress")} />
          </ChoiceGroup>
        </StepSection>
      )}

      <StepSection title={t("checkout.delivery.dateTitle")}>
        <Field
          label={t("checkout.delivery.dateLabel")}
          hint={
            earlyRequest
              ? t("checkout.delivery.dateEarly", { date: formatDate(estimate) })
              : t("checkout.delivery.dateHint", { date: formatDate(estimate) })
          }
          error={errors.requestedDate && t(errors.requestedDate)}
          className="sm:max-w-xs"
        >
          <Input
            type="date"
            min={minDate}
            value={draft.requestedDate}
            onChange={(event) => update({ requestedDate: event.target.value })}
            data-invalid={errors.requestedDate ? "true" : undefined}
          />
        </Field>
      </StepSection>
    </div>
  );
}
