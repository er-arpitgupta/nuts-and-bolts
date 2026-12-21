import { useId, useMemo, useState, type FormEvent } from "react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Button, Checkbox, Dialog, Field, Input, Select } from "@nb/ui";
import { EMPTY_ADDRESS, validateAddress, type Address, type AddressInput } from "./address";
import { countryOptions } from "./countries";

type Errors = Partial<Record<keyof AddressInput, MessageKey>>;
const FIELD_ORDER: Array<keyof AddressInput> = [
  "label",
  "name",
  "company",
  "line1",
  "line2",
  "city",
  "region",
  "postalCode",
  "country",
  "phone",
];

export interface AddressFormResult {
  input: AddressInput;
  makeDefaultShipping: boolean;
  makeDefaultBilling: boolean;
}

/**
 * Add / edit address dialog. Mount it with a fresh `key` each time it opens so the form starts
 * from `address` (or empty); it stays mounted while closing for the exit animation.
 */
export function AddressFormDialog({
  open,
  onClose,
  address,
  isDefaultShipping,
  isDefaultBilling,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  address: Address | null;
  isDefaultShipping: boolean;
  isDefaultBilling: boolean;
  onSave: (result: AddressFormResult) => void;
}) {
  const { t, locale } = useI18n();
  const prefix = useId();
  const formId = `${prefix}-form`;
  const [values, setValues] = useState<AddressInput>(() => {
    if (!address) return EMPTY_ADDRESS;
    const { id: _id, ...input } = address;
    return input;
  });
  const [errors, setErrors] = useState<Errors>({});
  const [makeDefaultShipping, setMakeDefaultShipping] = useState(false);
  const [makeDefaultBilling, setMakeDefaultBilling] = useState(false);
  const countries = useMemo(() => countryOptions(locale, values.country), [locale, values.country]);

  const set = (key: keyof AddressInput) => (event: { target: { value: string } }) => {
    setValues((current) => ({ ...current, [key]: event.target.value }));
    if (errors[key]) setErrors(({ [key]: _removed, ...rest }) => rest);
  };
  const field = (key: keyof AddressInput) => ({
    id: `${prefix}-${key}`,
    error: errors[key] ? t(errors[key]) : undefined,
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, String(value).trim()])
    ) as AddressInput;
    const next = validateAddress(trimmed);
    setErrors(next);
    const first = FIELD_ORDER.find((key) => next[key]);
    if (first) {
      document.getElementById(`${prefix}-${first}`)?.focus();
      return;
    }
    onSave({ input: trimmed, makeDefaultShipping, makeDefaultBilling });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={address ? t("account.addresses.editTitle") : t("account.addresses.addTitle")}
      description={t("common.requiredNote")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {address ? t("common.saveChanges") : t("account.addresses.save")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field
          {...field("label")}
          label={t("account.addresses.label")}
          hint={t("account.addresses.labelHint")}
          className="sm:col-span-2"
        >
          <Input value={values.label} onChange={set("label")} maxLength={40} />
        </Field>
        <Field {...field("name")} label={t("account.addresses.contactName")} required>
          <Input autoComplete="name" value={values.name} onChange={set("name")} maxLength={80} />
        </Field>
        <Field {...field("company")} label={t("account.addresses.company")}>
          <Input
            autoComplete="organization"
            value={values.company}
            onChange={set("company")}
            maxLength={80}
          />
        </Field>
        <Field
          {...field("line1")}
          label={t("account.addresses.line1")}
          required
          className="sm:col-span-2"
        >
          <Input
            autoComplete="address-line1"
            value={values.line1}
            onChange={set("line1")}
            maxLength={120}
          />
        </Field>
        <Field {...field("line2")} label={t("account.addresses.line2")} className="sm:col-span-2">
          <Input
            autoComplete="address-line2"
            value={values.line2}
            onChange={set("line2")}
            maxLength={120}
          />
        </Field>
        <Field {...field("city")} label={t("account.addresses.city")} required>
          <Input
            autoComplete="address-level2"
            value={values.city}
            onChange={set("city")}
            maxLength={80}
          />
        </Field>
        <Field {...field("region")} label={t("account.addresses.region")}>
          <Input
            autoComplete="address-level1"
            value={values.region}
            onChange={set("region")}
            maxLength={80}
          />
        </Field>
        <Field {...field("postalCode")} label={t("account.addresses.postalCode")} required>
          <Input
            autoComplete="postal-code"
            value={values.postalCode}
            onChange={set("postalCode")}
            maxLength={16}
          />
        </Field>
        <Field {...field("country")} label={t("account.addresses.country")} required>
          <Select
            value={values.country}
            onValueChange={(value) => set("country")({ target: { value } })}
            options={countries.map((country) => ({ value: country.code, label: country.name }))}
          />
        </Field>
        <Field
          {...field("phone")}
          label={t("account.addresses.phone")}
          hint={t("account.addresses.phoneHint")}
          className="sm:col-span-2"
        >
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={set("phone")}
            maxLength={24}
          />
        </Field>
        {(!isDefaultShipping || !isDefaultBilling) && (
          <fieldset className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface-2/50 p-4 sm:col-span-2">
            <legend className="sr-only">{t("account.addresses.makeDefault")}</legend>
            {!isDefaultShipping && (
              <Checkbox
                checked={makeDefaultShipping}
                onChange={(event) => setMakeDefaultShipping(event.target.checked)}
                label={t("account.addresses.useForShipping")}
              />
            )}
            {!isDefaultBilling && (
              <Checkbox
                checked={makeDefaultBilling}
                onChange={(event) => setMakeDefaultBilling(event.target.checked)}
                label={t("account.addresses.useForBilling")}
              />
            )}
          </fieldset>
        )}
      </form>
    </Dialog>
  );
}
