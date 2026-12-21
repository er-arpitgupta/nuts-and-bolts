import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { MapPin } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { countryName } from "@nb/commerce/account";
import { Input } from "@nb/ui";
import { suggestAddresses, type AddressSuggestion } from "../model/address-suggestions";

/**
 * Street or city input with address suggestions (ARIA 1.2 combobox with a listbox popup). Arrow
 * keys move through the suggestions, Enter picks one, Escape closes the list.
 */
export function AddressAutocomplete({
  value,
  onChange,
  onPick,
  autoComplete,
  maxLength,
}: {
  value: string;
  onChange: (value: string) => void;
  onPick: (suggestion: AddressSuggestion) => void;
  autoComplete: string;
  maxLength: number;
}) {
  const { t, locale } = useI18n();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = useMemo(() => suggestAddresses(value), [value]);
  const expanded = open && suggestions.length > 0;
  const optionId = (index: number) => `${listId}-option-${index}`;

  const pick = (suggestion: AddressSuggestion) => {
    onPick(suggestion);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((current) => (current + 1) % Math.max(suggestions.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActive((current) => (current <= 0 ? suggestions.length - 1 : current - 1));
    } else if (event.key === "Enter" && expanded && active >= 0) {
      event.preventDefault();
      pick(suggestions[active]!);
    } else if (event.key === "Escape" && expanded) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <div className="relative">
      <Input
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
        autoComplete={autoComplete}
        value={value}
        maxLength={maxLength}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label={t("checkout.address.suggestions")}
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 animate-scale-in overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-pop"
      >
        {suggestions.map((suggestion, index) => (
          // Keyboard selection happens on the input (aria-activedescendant).
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events
          <li
            key={`${suggestion.line1}-${suggestion.postalCode}`}
            id={optionId(index)}
            role="option"
            aria-selected={index === active}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => pick(suggestion)}
            className={cn(
              "flex cursor-pointer items-start gap-2 rounded-lg px-2.5 py-2 text-sm",
              index === active ? "bg-surface-2" : "hover:bg-surface-2"
            )}
          >
            <MapPin className="mt-0.5 size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-medium text-fg">{suggestion.line1}</span>
              <span className="block text-xs text-fg-muted">
                {[suggestion.city, suggestion.region, suggestion.postalCode]
                  .filter(Boolean)
                  .join(" ")}{" "}
                · {countryName(suggestion.country, locale)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        {open && value.trim().length >= 2
          ? t("checkout.address.suggestionCount", { count: suggestions.length })
          : ""}
      </p>
    </div>
  );
}
