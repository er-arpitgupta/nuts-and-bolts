import { Lock } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Field, Input } from "@nb/ui";
import {
  CARD_BRAND_NAMES,
  cvcLength,
  detectBrand,
  formatCardNumber,
  formatExpiryInput,
  maxCardLength,
  type CardInput,
} from "@/entities/payment-method";
import { CardBrandMark } from "./CardBrandMark";
import { cardFieldId } from "./card-form";

/**
 * Card number (formatted, brand detected), expiry, security code and name, with the browser's
 * `cc-*` autofill. Values stay in component state: they are never saved.
 */
export function CardFields({
  value,
  onChange,
  errors = {},
  idPrefix,
}: {
  value: CardInput;
  onChange: (value: CardInput) => void;
  errors?: Partial<Record<keyof CardInput, string>>;
  idPrefix: string;
}) {
  const { t } = useI18n();
  const brand = detectBrand(value.number);
  const set = (field: keyof CardInput, next: string) => onChange({ ...value, [field]: next });
  const groups = brand === "amex" ? 2 : 3;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        id={cardFieldId(idPrefix, "number")}
        label={t("payments.card.number")}
        error={errors.number}
        required
        className="sm:col-span-2"
      >
        <Input
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="1234 1234 1234 1234"
          value={value.number}
          maxLength={maxCardLength(brand) + groups + 1}
          onChange={(event) => set("number", formatCardNumber(event.target.value))}
          endAdornment={<CardBrandMark brand={brand} className="me-1" />}
          className="font-mono tracking-wide"
        />
      </Field>
      <p className="sr-only" aria-live="polite">
        {brand !== "unknown" ? t("payments.card.brand", { brand: CARD_BRAND_NAMES[brand] }) : ""}
      </p>
      <Field
        id={cardFieldId(idPrefix, "expiry")}
        label={t("payments.card.expiry")}
        hint={t("payments.card.expiryHint")}
        error={errors.expiry}
        required
      >
        <Input
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/YY"
          value={value.expiry}
          maxLength={5}
          onChange={(event) => set("expiry", formatExpiryInput(event.target.value))}
          className="font-mono"
        />
      </Field>
      <Field
        id={cardFieldId(idPrefix, "cvc")}
        label={t("payments.card.cvc")}
        hint={t("payments.card.cvcHint")}
        error={errors.cvc}
        required
      >
        <Input
          inputMode="numeric"
          autoComplete="cc-csc"
          placeholder={"•".repeat(cvcLength(brand))}
          value={value.cvc}
          maxLength={4}
          onChange={(event) => set("cvc", event.target.value.replace(/\D/g, ""))}
          endAdornment={<Lock className="me-2 size-4 text-fg-subtle" aria-hidden="true" />}
          className="font-mono"
        />
      </Field>
      <Field
        id={cardFieldId(idPrefix, "name")}
        label={t("payments.card.name")}
        error={errors.name}
        required
        className="sm:col-span-2"
      >
        <Input
          autoComplete="cc-name"
          value={value.name}
          maxLength={80}
          onChange={(event) => set("name", event.target.value)}
        />
      </Field>
    </div>
  );
}
