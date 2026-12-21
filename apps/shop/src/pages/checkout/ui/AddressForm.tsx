import { useMemo } from "react";
import { useI18n } from "@nb/platform/i18n";
import { countryOptions, type AddressInput } from "@nb/commerce/account";
import { Field, Input, Select } from "@nb/ui";
import { fieldId, type DraftErrors } from "../model/draft";
import { AddressAutocomplete } from "./AddressAutocomplete";

/** Inline address form with autofill tokens and address suggestions on street and city. */
export function AddressForm({
  value,
  onChange,
  errors,
}: {
  value: AddressInput;
  onChange: (value: AddressInput) => void;
  errors: DraftErrors;
}) {
  const { t, locale } = useI18n();
  const countries = useMemo(() => countryOptions(locale, value.country), [locale, value.country]);
  const set = (key: keyof AddressInput) => (next: string) => onChange({ ...value, [key]: next });
  const field = (key: keyof AddressInput) => {
    const error = errors[`address.${key}`];
    return { id: fieldId(`address.${key}`), error: error ? t(error) : undefined };
  };
  const pick = (suggestion: Omit<AddressInput, "label" | "name" | "company" | "phone">) =>
    onChange({ ...value, ...suggestion });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field {...field("name")} label={t("account.addresses.contactName")} required>
        <Input
          autoComplete="name"
          value={value.name}
          maxLength={80}
          onChange={(event) => set("name")(event.target.value)}
        />
      </Field>
      <Field {...field("company")} label={t("account.addresses.company")}>
        <Input
          autoComplete="organization"
          value={value.company}
          maxLength={80}
          onChange={(event) => set("company")(event.target.value)}
        />
      </Field>
      <Field
        {...field("line1")}
        label={t("account.addresses.line1")}
        hint={t("checkout.address.autocompleteHint")}
        required
        className="sm:col-span-2"
      >
        <AddressAutocomplete
          value={value.line1}
          onChange={set("line1")}
          onPick={pick}
          autoComplete="address-line1"
          maxLength={120}
        />
      </Field>
      <Field {...field("line2")} label={t("account.addresses.line2")} className="sm:col-span-2">
        <Input
          autoComplete="address-line2"
          value={value.line2}
          maxLength={120}
          onChange={(event) => set("line2")(event.target.value)}
        />
      </Field>
      <Field {...field("city")} label={t("account.addresses.city")} required>
        <AddressAutocomplete
          value={value.city}
          onChange={set("city")}
          onPick={pick}
          autoComplete="address-level2"
          maxLength={80}
        />
      </Field>
      <Field {...field("region")} label={t("account.addresses.region")}>
        <Input
          autoComplete="address-level1"
          value={value.region}
          maxLength={80}
          onChange={(event) => set("region")(event.target.value)}
        />
      </Field>
      <Field {...field("postalCode")} label={t("account.addresses.postalCode")} required>
        <Input
          autoComplete="postal-code"
          value={value.postalCode}
          maxLength={16}
          onChange={(event) => set("postalCode")(event.target.value)}
        />
      </Field>
      <Field {...field("country")} label={t("account.addresses.country")} required>
        <Select
          value={value.country}
          onValueChange={set("country")}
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
          value={value.phone}
          maxLength={24}
          onChange={(event) => set("phone")(event.target.value)}
        />
      </Field>
    </div>
  );
}
