import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Field, Input } from "@nb/ui";
import { displayToUsd, usdToDisplay } from "../model/params";

/**
 * Min/max unit price. Amounts are typed in the display currency and stored in USD; they apply on
 * Enter or the arrow button, so the list does not reload while the buyer is typing.
 */
export function PriceFilter({
  min,
  max,
  range,
  onApply,
}: {
  min: number | null;
  max: number | null;
  range: { min: number; max: number };
  onApply: (min: number | null, max: number | null) => void;
}) {
  const { t, currency } = useI18n();
  const toInput = (value: number | null) =>
    value === null ? "" : String(usdToDisplay(value, currency));
  const key = `${min}|${max}|${currency}`;
  const [draft, setDraft] = useState({ min: toInput(min), max: toInput(max) });
  const [previousKey, setPreviousKey] = useState(key);
  if (key !== previousKey) {
    setPreviousKey(key);
    setDraft({ min: toInput(min), max: toInput(max) });
  }

  const nextMin = displayToUsd(draft.min, currency);
  const nextMax = displayToUsd(draft.max, currency);
  const changed = nextMin !== min || nextMax !== max;

  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (nextMin !== null && nextMax !== null && nextMin > nextMax) onApply(nextMax, nextMin);
        else onApply(nextMin, nextMax);
      }}
    >
      <Field
        label={t("catalog.filter.minPrice")}
        className="flex-1 [&_label]:text-xs [&_label]:text-fg-muted"
      >
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          inputSize="sm"
          value={draft.min}
          placeholder={String(Math.floor(usdToDisplay(range.min, currency)))}
          onChange={(event) => setDraft((value) => ({ ...value, min: event.target.value }))}
        />
      </Field>
      <span className="pb-1.5 text-fg-subtle" aria-hidden="true">
        –
      </span>
      <Field
        label={t("catalog.filter.maxPrice")}
        className="flex-1 [&_label]:text-xs [&_label]:text-fg-muted"
      >
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          inputSize="sm"
          value={draft.max}
          placeholder={String(Math.ceil(usdToDisplay(range.max, currency)))}
          onChange={(event) => setDraft((value) => ({ ...value, max: event.target.value }))}
        />
      </Field>
      <Button
        type="submit"
        size="icon-sm"
        variant={changed ? "primary" : "secondary"}
        aria-label={t("catalog.filter.applyPrice")}
        title={t("catalog.filter.applyPrice")}
      >
        <ArrowRight className="flip-rtl" aria-hidden="true" />
      </Button>
    </form>
  );
}
