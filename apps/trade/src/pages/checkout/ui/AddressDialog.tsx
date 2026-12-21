import { useId, useMemo, useState } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, Select, toast } from "@nb/ui";
import {
  EMPTY_ADDRESS,
  addAddress,
  validateAddress,
  type Address,
  type AddressInput,
} from "@/entities/user";

const COUNTRIES = [
  "US",
  "CA",
  "MX",
  "GB",
  "IE",
  "DE",
  "FR",
  "NL",
  "ES",
  "IT",
  "PL",
  "AE",
  "SA",
  "IN",
  "JP",
  "KR",
  "CN",
  "AU",
  "BR",
  "TR",
];

/** "Add a new address" form; the address is saved to the user's address book and selected. */
export function AddressDialog({
  open,
  onClose,
  userId,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  userId: string;
  onAdded: (address: Address) => void;
}) {
  const { t } = useI18n();
  const formId = useId();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("checkout.address.dialogTitle")}
      description={t("checkout.address.dialogDescription")}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {t("checkout.address.save")}
          </Button>
        </>
      }
    >
      <AddressForm
        id={formId}
        onSubmit={(input) => {
          const address = addAddress(userId, input);
          toast.success(t("checkout.address.added"));
          onAdded(address);
          onClose();
        }}
      />
    </Dialog>
  );
}

function AddressForm({ id, onSubmit }: { id: string; onSubmit: (input: AddressInput) => void }) {
  const { t, locale } = useI18n();
  const [values, setValues] = useState<AddressInput>(EMPTY_ADDRESS);
  const [errors, setErrors] = useState<ReturnType<typeof validateAddress>>({});
  const countryNames = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    return COUNTRIES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) =>
      a.name.localeCompare(b.name, locale)
    );
  }, [locale]);

  const field = (name: keyof AddressInput) => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });
  const error = (name: keyof AddressInput) => {
    const key = errors[name];
    return key ? t(key) : undefined;
  };

  return (
    <form
      id={id}
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        const found = validateAddress(values);
        setErrors(found);
        if (Object.keys(found).length) {
          event.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
          return;
        }
        onSubmit({
          ...values,
          name: values.name.trim(),
          line1: values.line1.trim(),
          city: values.city.trim(),
          postalCode: values.postalCode.trim(),
        });
      }}
    >
      <Field
        label={t("checkout.address.label")}
        hint={t("checkout.address.labelHint")}
        className="sm:col-span-2"
      >
        <Input {...field("label")} maxLength={40} autoFocus />
      </Field>
      <Field label={t("checkout.address.name")} error={error("name")} required>
        <Input {...field("name")} autoComplete="name" maxLength={80} />
      </Field>
      <Field label={t("checkout.address.company")}>
        <Input {...field("company")} autoComplete="organization" maxLength={80} />
      </Field>
      <Field
        label={t("checkout.address.line1")}
        error={error("line1")}
        required
        className="sm:col-span-2"
      >
        <Input {...field("line1")} autoComplete="address-line1" maxLength={120} />
      </Field>
      <Field label={t("checkout.address.line2")} className="sm:col-span-2">
        <Input {...field("line2")} autoComplete="address-line2" maxLength={120} />
      </Field>
      <Field label={t("checkout.address.city")} error={error("city")} required>
        <Input {...field("city")} autoComplete="address-level2" maxLength={80} />
      </Field>
      <Field label={t("checkout.address.region")}>
        <Input {...field("region")} autoComplete="address-level1" maxLength={80} />
      </Field>
      <Field label={t("checkout.address.postalCode")} error={error("postalCode")} required>
        <Input {...field("postalCode")} autoComplete="postal-code" maxLength={20} />
      </Field>
      <Field label={t("checkout.address.country")} error={error("country")} required>
        <Select
          value={values.country}
          onValueChange={(value) => field("country").onChange({ target: { value } })}
          options={countryNames.map((country) => ({ value: country.code, label: country.name }))}
        />
      </Field>
      <Field label={t("checkout.address.phone")} error={error("phone")} className="sm:col-span-2">
        <Input {...field("phone")} type="tel" autoComplete="tel" maxLength={30} />
      </Field>
    </form>
  );
}
