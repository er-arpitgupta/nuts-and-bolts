import type { Ref } from "react";
import { Link } from "react-router";
import { UserRound } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { Checkbox, Field, Input } from "@nb/ui";
import type { Customer } from "@/entities/customer";
import {
  ExpressCheckout,
  type ExpressContact,
  type ExpressResult,
} from "@/features/payment/ExpressCheckout";
import { fieldId, type CheckoutDraft, type DraftErrors } from "../model/draft";
import { StepSection } from "./CheckoutParts";

export function ContactStep({
  draft,
  update,
  errors,
  customer,
  expressContact,
  onExpress,
  headingRef,
}: {
  draft: CheckoutDraft;
  update: (patch: Partial<CheckoutDraft>) => void;
  errors: DraftErrors;
  customer: Customer | null;
  expressContact: ExpressContact;
  onExpress: (result: ExpressResult) => void;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const { t } = useI18n();
  const error = (key: string) => (errors[key] ? t(errors[key]!) : undefined);
  return (
    <>
      <ExpressCheckout
        contact={expressContact}
        onComplete={onExpress}
        className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6"
      />
      <StepSection
        title={t("checkout.contact.title")}
        description={t("checkout.contact.description")}
        headingRef={headingRef}
      >
        <div className="flex flex-col gap-4">
          {customer ? (
            <p className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-sm text-fg-muted">
              <UserRound className="size-4 shrink-0" aria-hidden="true" />
              {t("checkout.contact.signedInAs", { name: customer.name })}
            </p>
          ) : (
            <p className="text-sm text-fg-muted">
              <Trans
                k="checkout.contact.signIn"
                tags={{
                  login: (children) => (
                    <Link
                      to="/login?redirect=%2Fcheckout"
                      className="font-semibold text-primary underline-offset-2 hover:underline"
                    >
                      {children}
                    </Link>
                  ),
                }}
              />
            </p>
          )}
          <Field id={fieldId("email")} label={t("common.email")} error={error("email")} required>
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={draft.email}
              readOnly={Boolean(customer)}
              onChange={(event) => update({ email: event.target.value })}
              maxLength={120}
            />
          </Field>
          <Field
            id={fieldId("phone")}
            label={t("checkout.contact.phone")}
            hint={t("checkout.contact.phoneHint")}
            error={error("phone")}
          >
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={draft.phone}
              onChange={(event) => update({ phone: event.target.value })}
              maxLength={24}
            />
          </Field>
          {!customer?.marketing.email && (
            <Checkbox
              checked={draft.marketing}
              onChange={(event) => update({ marketing: event.target.checked })}
              label={t("checkout.contact.marketing")}
            />
          )}
        </div>
      </StepSection>
    </>
  );
}
