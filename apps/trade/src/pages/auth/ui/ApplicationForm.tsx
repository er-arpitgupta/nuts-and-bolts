import { useId, useMemo, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Checkbox, Field, Input, Select, Textarea } from "@nb/ui";
import { countryOptions } from "@nb/commerce/account";
import {
  EMPLOYEE_BANDS,
  EMPTY_APPLICATION,
  INDUSTRIES,
  MESSAGE_MAX_LENGTH,
  REFERRAL_SOURCES,
  REQUESTED_TERMS,
  SPEND_BANDS,
  employeeBandLabel,
  spendBandLabel,
  submitApplication,
  validateApplication,
  type ApplicationErrors,
  type ApplicationField,
  type ApplicationInput,
  type EmployeeBand,
  type Industry,
  type ReferralSource,
  type SpendBand,
  type TradeApplication,
} from "@/entities/application";
import { ChoiceGroup, RadioCard, StepSection } from "@/pages/checkout/ui/RadioCard";
import { FIELD_LABELS, orderedErrors } from "../model/application-form";
import { ErrorSummary } from "./ErrorSummary";

type TextField =
  | "legalName"
  | "tradingName"
  | "taxId"
  | "website"
  | "contactName"
  | "jobTitle"
  | "email"
  | "phone"
  | "line1"
  | "line2"
  | "city"
  | "region"
  | "postalCode"
  | "message";

/**
 * "Apply for a trade account": company, contact, billing address, requested payment terms and a
 * message. Errors are shown per field and in a summary, and the first invalid field gets focus.
 */
export function ApplicationForm({
  onSubmitted,
}: {
  onSubmitted: (application: TradeApplication) => void;
}) {
  const { t, locale } = useI18n();
  const prefix = useId();
  const fieldId = (name: ApplicationField) => `${prefix}-${name}`;
  const [values, setValues] = useState<ApplicationInput>(EMPTY_APPLICATION);
  const [errors, setErrors] = useState<ApplicationErrors>({});
  const [showSummary, setShowSummary] = useState(false);
  const [pending, setPending] = useState(false);

  const countries = useMemo(() => countryOptions(locale, values.country), [locale, values.country]);
  const usd = useMemo(() => {
    const format = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
    return (amount: number) => format.format(amount);
  }, [locale]);

  const update = <K extends ApplicationField>(name: K, value: ApplicationInput[K]) => {
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors(({ [name]: _removed, ...rest }) => rest);
  };
  const onText = (name: TextField) => (event: { target: { value: string } }) =>
    update(name, event.target.value);
  const field = (name: ApplicationField) => ({
    id: fieldId(name),
    label: t(FIELD_LABELS[name]),
    error: errors[name] ? t(errors[name]) : undefined,
  });

  const focusFirst = (next: ApplicationErrors) => {
    const first = orderedErrors(next)[0];
    if (first) document.getElementById(fieldId(first.field))?.focus();
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next = validateApplication(values);
    setErrors(next);
    setShowSummary(true);
    if (Object.keys(next).length) {
      focusFirst(next);
      return;
    }
    setPending(true);
    const result = await submitApplication(values);
    setPending(false);
    if (!result.ok) {
      setErrors(result.fieldErrors);
      focusFirst(result.fieldErrors);
      return;
    }
    onSubmitted(result.application);
  };

  const summary = showSummary
    ? orderedErrors(errors).map((item) => ({
        id: fieldId(item.field),
        label: t(FIELD_LABELS[item.field]),
        error: t(item.error),
      }))
    : [];
  const choose = t("apply.choose");

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      aria-busy={pending || undefined}
      className="flex flex-col gap-5"
    >
      <ErrorSummary items={summary} />
      <p className="-mt-1 text-xs text-fg-subtle">{t("common.requiredNote")}</p>

      <StepSection
        id={`${prefix}-company`}
        title={t("apply.section.company")}
        description={t("apply.section.companyHint")}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field {...field("legalName")} required>
            <Input
              autoComplete="organization"
              value={values.legalName}
              onChange={onText("legalName")}
              maxLength={80}
            />
          </Field>
          <Field {...field("tradingName")} hint={t("apply.fields.tradingNameHint")}>
            <Input value={values.tradingName} onChange={onText("tradingName")} maxLength={80} />
          </Field>
          <Field {...field("taxId")} hint={t("apply.fields.taxIdHint")} required>
            <Input
              value={values.taxId}
              onChange={onText("taxId")}
              maxLength={24}
              autoCapitalize="characters"
              spellCheck={false}
              className="font-mono"
            />
          </Field>
          <Field {...field("industry")} required>
            <Select<Industry | "">
              value={values.industry}
              onValueChange={(value) => update("industry", value)}
              placeholder={choose}
              options={INDUSTRIES.map((id) => ({ value: id, label: t(`apply.industry.${id}`) }))}
            />
          </Field>
          <Field {...field("website")}>
            <Input
              type="url"
              inputMode="url"
              autoComplete="url"
              value={values.website}
              onChange={onText("website")}
              maxLength={120}
              spellCheck={false}
            />
          </Field>
          <Field {...field("employees")} required>
            <Select<EmployeeBand | "">
              value={values.employees}
              onValueChange={(value) => update("employees", value)}
              placeholder={choose}
              options={EMPLOYEE_BANDS.map((band) => ({
                value: band.id,
                label: employeeBandLabel(band.id, t),
              }))}
            />
          </Field>
          <Field
            {...field("monthlySpend")}
            hint={t("apply.fields.monthlySpendHint")}
            required
            className="sm:col-span-2"
          >
            <Select<SpendBand | "">
              value={values.monthlySpend}
              onValueChange={(value) => update("monthlySpend", value)}
              placeholder={choose}
              options={SPEND_BANDS.map((band) => ({
                value: band.id,
                label: spendBandLabel(band.id, t, usd),
              }))}
            />
          </Field>
        </div>
      </StepSection>

      <StepSection
        id={`${prefix}-contact`}
        title={t("apply.section.contact")}
        description={t("apply.section.contactHint")}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field {...field("contactName")} required>
            <Input
              autoComplete="name"
              value={values.contactName}
              onChange={onText("contactName")}
              maxLength={80}
            />
          </Field>
          <Field {...field("jobTitle")} required>
            <Input
              autoComplete="organization-title"
              value={values.jobTitle}
              onChange={onText("jobTitle")}
              maxLength={80}
            />
          </Field>
          <Field {...field("email")} hint={t("apply.fields.emailHint")} required>
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder={t("auth.fields.emailPlaceholder")}
              value={values.email}
              onChange={onText("email")}
              maxLength={120}
            />
          </Field>
          <Field {...field("phone")} hint={t("apply.fields.phoneHint")} required>
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={onText("phone")}
              maxLength={24}
            />
          </Field>
        </div>
      </StepSection>

      <StepSection
        id={`${prefix}-billing`}
        title={t("apply.section.billing")}
        description={t("apply.section.billingHint")}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field {...field("line1")} required className="sm:col-span-2">
            <Input
              autoComplete="billing address-line1"
              value={values.line1}
              onChange={onText("line1")}
              maxLength={120}
            />
          </Field>
          <Field {...field("line2")} className="sm:col-span-2">
            <Input
              autoComplete="billing address-line2"
              value={values.line2}
              onChange={onText("line2")}
              maxLength={120}
            />
          </Field>
          <Field {...field("city")} required>
            <Input
              autoComplete="billing address-level2"
              value={values.city}
              onChange={onText("city")}
              maxLength={80}
            />
          </Field>
          <Field {...field("region")}>
            <Input
              autoComplete="billing address-level1"
              value={values.region}
              onChange={onText("region")}
              maxLength={80}
            />
          </Field>
          <Field {...field("postalCode")} required>
            <Input
              autoComplete="billing postal-code"
              value={values.postalCode}
              onChange={onText("postalCode")}
              maxLength={16}
            />
          </Field>
          <Field {...field("country")} required>
            <Select
              value={values.country}
              onValueChange={(value) => update("country", value)}
              options={countries.map((country) => ({ value: country.code, label: country.name }))}
            />
          </Field>
        </div>
      </StepSection>

      <StepSection
        id={`${prefix}-terms`}
        title={t("apply.section.terms")}
        description={t("apply.section.termsHint")}
      >
        <ChoiceGroup labelledBy={`${prefix}-terms-title`} className="sm:grid-cols-3">
          {REQUESTED_TERMS.map((terms) => (
            <RadioCard
              key={terms}
              name={`${prefix}-requestedTerms`}
              value={terms}
              checked={values.requestedTerms === terms}
              onChange={() => update("requestedTerms", terms)}
            >
              <span className="block text-sm font-semibold text-fg">
                {t(`invoices.terms.${terms}`)}
              </span>
              <span className="mt-0.5 block text-xs text-fg-muted">
                {t(`apply.terms.${terms}`)}
              </span>
            </RadioCard>
          ))}
        </ChoiceGroup>
      </StepSection>

      <StepSection
        id={`${prefix}-more`}
        title={t("apply.section.more")}
        description={t("apply.section.moreHint")}
      >
        <div className="grid gap-4">
          <Field {...field("referral")}>
            <Select<ReferralSource | "">
              value={values.referral}
              onValueChange={(value) => update("referral", value)}
              placeholder={choose}
              options={REFERRAL_SOURCES.map((id) => ({
                value: id,
                label: t(`apply.referral.${id}`),
              }))}
            />
          </Field>
          <Field
            {...field("message")}
            hint={
              errors.message
                ? undefined
                : t("contact.form.counter", {
                    count: values.message.length,
                    max: MESSAGE_MAX_LENGTH,
                  })
            }
          >
            <Textarea
              rows={4}
              value={values.message}
              onChange={onText("message")}
              maxLength={MESSAGE_MAX_LENGTH}
              placeholder={t("apply.fields.messagePlaceholder")}
            />
          </Field>
        </div>
      </StepSection>

      <div className="flex flex-col gap-1.5">
        <Checkbox
          id={fieldId("acceptedTerms")}
          checked={values.acceptedTerms}
          onChange={(event) => update("acceptedTerms", event.target.checked)}
          aria-invalid={errors.acceptedTerms ? true : undefined}
          aria-describedby={errors.acceptedTerms ? `${fieldId("acceptedTerms")}-error` : undefined}
          label={t("auth.register.terms")}
        />
        {errors.acceptedTerms && (
          <p
            id={`${fieldId("acceptedTerms")}-error`}
            role="alert"
            className="animate-fade-in ps-6.5 text-xs font-medium text-danger"
          >
            {t(errors.acceptedTerms)}
          </p>
        )}
      </div>

      <Button
        type="submit"
        size="lg"
        loading={pending}
        icon={<Send className="flip-rtl" aria-hidden="true" />}
        className="w-full sm:w-auto sm:self-start"
      >
        {pending ? t("apply.submitting") : t("apply.submit")}
      </Button>
    </form>
  );
}
