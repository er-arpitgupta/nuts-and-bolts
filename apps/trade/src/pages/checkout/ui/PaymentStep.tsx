import { useId } from "react";
import { Building2, CreditCard, Info } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Checkbox, Field, Input, Progress, Textarea } from "@nb/ui";
import type { PaymentMethod } from "@/entities/order";
import type { Address, Company } from "@/entities/user";
import {
  NOTES_MAX_LENGTH,
  PO_MAX_LENGTH,
  type CheckoutDraft,
  type DraftErrors,
} from "../model/steps";
import { AddAddressCard, AddressLines, ChoiceGroup, RadioCard, StepSection } from "./RadioCard";

export function PaymentStep({
  draft,
  update,
  errors,
  company,
  credit,
  account,
  paymentMethod,
  total,
  addresses,
  defaultBillingId,
  onAddAddress,
}: {
  draft: CheckoutDraft;
  update: (patch: Partial<CheckoutDraft>) => void;
  errors: DraftErrors;
  company: Company | null;
  credit: { limit: number; available: number };
  account: {
    available: boolean;
    reason: "checkout.errors.noTerms" | "checkout.errors.creditLimit" | null;
  };
  paymentMethod: PaymentMethod;
  total: number;
  addresses: readonly Address[];
  defaultBillingId: string | null;
  onAddAddress: () => void;
}) {
  const { t, formatMoney } = useI18n();
  const id = useId();
  const hasTerms = Boolean(
    company && company.paymentTerms !== "PREPAID" && company.creditLimit > 0
  );
  const pickup = draft.shippingMethod === "pickup";
  const chooseBilling = pickup || !draft.billingSameAsShipping;
  const used = Math.max(credit.limit - credit.available, 0);

  return (
    <div className="flex flex-col gap-5">
      <StepSection title={t("checkout.payment.methodTitle")} id={`${id}-method`}>
        <ChoiceGroup labelledBy={`${id}-method-title`} className="sm:grid-cols-2">
          <RadioCard
            name="payment-method"
            value="account"
            checked={paymentMethod === "account"}
            onChange={() => update({ paymentMethod: "account" })}
            disabled={!account.available}
            describedBy={account.reason ? `${id}-account-reason` : undefined}
          >
            <span className="flex flex-wrap items-center gap-2 font-medium text-fg">
              <Building2 className="size-4 text-primary" aria-hidden="true" />
              {t("checkout.paymentMethod.account")}
              {company && hasTerms && (
                <Badge tone="info">{t(`invoices.terms.${company.paymentTerms}`)}</Badge>
              )}
              {!account.available && (
                <Badge tone="neutral">{t("checkout.payment.unavailable")}</Badge>
              )}
            </span>
            {company && hasTerms && (
              <span className="mt-1 block text-xs text-fg-muted">
                {t("checkout.payment.accountHint", {
                  terms: t(`invoices.terms.${company.paymentTerms}`),
                })}
              </span>
            )}
            {account.reason && (
              <span
                id={`${id}-account-reason`}
                className="mt-2 block text-xs font-medium text-warning"
              >
                {t(account.reason)}
              </span>
            )}
          </RadioCard>
          <RadioCard
            name="payment-method"
            value="card"
            checked={paymentMethod === "card"}
            onChange={() => update({ paymentMethod: "card" })}
          >
            <span className="flex items-center gap-2 font-medium text-fg">
              <CreditCard className="size-4 text-primary" aria-hidden="true" />
              {t("checkout.paymentMethod.card")}
            </span>
            <span className="mt-1 block text-xs text-fg-muted">
              {t("checkout.payment.cardHint")}
            </span>
            <span className="mt-2 flex items-center gap-1.5 text-xs text-fg-subtle">
              <Info className="size-3.5 shrink-0" aria-hidden="true" />
              {t("checkout.payment.cardDemo")}
            </span>
          </RadioCard>
        </ChoiceGroup>

        {hasTerms && (
          <div className="mt-4 rounded-xl bg-surface-2/70 p-4">
            <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="text-fg-muted">
                {t("checkout.payment.availableCredit", {
                  available: formatMoney(credit.available),
                  limit: formatMoney(credit.limit),
                })}
              </span>
              {account.available && (
                <span className="text-xs text-fg-subtle">
                  {t("checkout.payment.afterOrder", {
                    amount: formatMoney(Math.max(credit.available - total, 0)),
                  })}
                </span>
              )}
            </p>
            <Progress
              className="mt-2"
              value={used}
              max={credit.limit}
              tone={
                account.available ? (used / credit.limit > 0.8 ? "warning" : "primary") : "danger"
              }
              label={t("checkout.payment.creditUsed")}
            />
          </div>
        )}
      </StepSection>

      <StepSection title={t("checkout.payment.detailsTitle")}>
        <div className="grid gap-4">
          <Field
            label={t("checkout.payment.poLabel")}
            required={Boolean(company?.poRequired)}
            hint={
              company?.poRequired
                ? t("checkout.payment.poRequiredHint")
                : t("checkout.payment.poOptionalHint")
            }
            error={errors.poNumber && t(errors.poNumber)}
            className="sm:max-w-sm"
          >
            <Input
              value={draft.poNumber}
              maxLength={PO_MAX_LENGTH + 5}
              autoComplete="off"
              onChange={(event) => update({ poNumber: event.target.value })}
              className="font-mono"
            />
          </Field>
          <Field
            label={t("checkout.payment.notesLabel")}
            hint={t("checkout.payment.notesHint")}
            error={errors.notes && t(errors.notes)}
          >
            <Textarea
              value={draft.notes}
              maxLength={NOTES_MAX_LENGTH}
              rows={3}
              onChange={(event) => update({ notes: event.target.value })}
            />
          </Field>
        </div>
      </StepSection>

      <StepSection title={t("checkout.payment.billingTitle")} id={`${id}-billing`}>
        {!pickup && (
          <Checkbox
            checked={draft.billingSameAsShipping}
            onChange={(event) => update({ billingSameAsShipping: event.target.checked })}
            label={t("checkout.payment.billingSame")}
            className="mb-4"
          />
        )}
        {chooseBilling && (
          <ChoiceGroup
            labelledBy={`${id}-billing-title`}
            error={errors.billingAddressId && t(errors.billingAddressId)}
            className="animate-fade-in sm:grid-cols-2"
          >
            {addresses.map((address) => (
              <RadioCard
                key={address.id}
                name="billing-address"
                value={address.id}
                checked={draft.billingAddressId === address.id}
                onChange={() => update({ billingAddressId: address.id })}
              >
                {(address.label || address.id === defaultBillingId) && (
                  <span className="mb-1 flex flex-wrap items-center gap-2">
                    {address.label && (
                      <span className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">
                        {address.label}
                      </span>
                    )}
                    {address.id === defaultBillingId && (
                      <Badge tone="primary">{t("checkout.delivery.default")}</Badge>
                    )}
                  </span>
                )}
                <AddressLines address={address} />
              </RadioCard>
            ))}
            <AddAddressCard onClick={onAddAddress} label={t("checkout.delivery.addAddress")} />
          </ChoiceGroup>
        )}
      </StepSection>
    </div>
  );
}
