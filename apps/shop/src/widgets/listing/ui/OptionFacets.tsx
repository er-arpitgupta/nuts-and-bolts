import { Check } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { APPAREL_SIZES, COLORS, useColorLabel, type FacetOption } from "@/entities/product";
import { toggleValue } from "../model/params";
import { usePendingValue } from "../model/usePendingValue";

const hexOf = (id: string) => COLORS.find((color) => color.id === id)?.hex ?? "#9ca3af";

/** Light swatches get a dark tick, dark ones a white tick. */
function isLight(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}

/** Colour filter: swatch checkboxes with names and counts. */
export function ColorFacet({
  options,
  selected: committed,
  onChange,
}: {
  options: FacetOption[];
  selected: readonly string[];
  onChange: (values: string[]) => void;
}) {
  const { formatNumber } = useI18n();
  const colorLabel = useColorLabel();
  const [selected, setSelected] = usePendingValue(committed);
  const missing = selected.filter((value) => !options.some((option) => option.value === value));
  const all = [...options, ...missing.map((value) => ({ value, count: 0 }))];
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
      {all.map((option) => {
        const checked = selected.includes(option.value);
        const hex = hexOf(option.value);
        return (
          <li key={option.value}>
            <label className="flex cursor-pointer items-center gap-2 rounded-md py-0.5 text-sm text-fg hover:text-primary has-disabled:cursor-not-allowed has-disabled:opacity-50">
              <input
                type="checkbox"
                checked={checked}
                disabled={!checked && option.count === 0}
                onChange={() => {
                  const next = toggleValue(selected, option.value);
                  setSelected(next);
                  onChange(next);
                }}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full ring-1 ring-border-strong transition-shadow ring-inset peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                  checked && "ring-2 ring-primary ring-offset-2 ring-offset-surface"
                )}
                style={{ backgroundColor: hex }}
              >
                {checked && (
                  <Check
                    className={cn("size-3.5", isLight(hex) ? "text-gray-900" : "text-white")}
                    strokeWidth={3}
                  />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate">{colorLabel(option.value)}</span>
              <span className="text-xs text-fg-subtle tabular-nums">
                {formatNumber(option.count)}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/** Size filter: letter sizes and EU shoe sizes as toggle chips (sizes in stock only). */
export function SizeFacet({
  options,
  selected: committed,
  onChange,
}: {
  options: FacetOption[];
  selected: readonly string[];
  onChange: (values: string[]) => void;
}) {
  const { t } = useI18n();
  const [selected, setSelected] = usePendingValue(committed);
  const letters = options.filter((option) => APPAREL_SIZES.includes(option.value));
  const shoes = options.filter((option) => !APPAREL_SIZES.includes(option.value));
  const groups = [
    { id: "apparel", label: t("catalog.filter.sizeApparel"), options: letters },
    { id: "shoes", label: t("catalog.filter.sizeShoes"), options: shoes },
  ].filter((group) => group.options.length > 0);

  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <div key={group.id}>
          <p className="mb-1.5 text-xs font-medium text-fg-muted">{group.label}</p>
          <ul className="flex flex-wrap gap-1.5">
            {group.options.map((option) => {
              const checked = selected.includes(option.value);
              return (
                <li key={option.value}>
                  <label className="cursor-pointer has-disabled:cursor-not-allowed has-disabled:opacity-50">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!checked && option.count === 0}
                      onChange={() => {
                        const next = toggleValue(selected, option.value);
                        setSelected(next);
                        onChange(next);
                      }}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid h-8 min-w-10 place-items-center rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                        checked
                          ? "border-primary bg-primary-soft text-primary-soft-fg"
                          : "border-border bg-surface text-fg hover:border-border-strong"
                      )}
                    >
                      {option.value}
                    </span>
                    <span className="sr-only">
                      {t("catalog.filter.sizeOption", { size: option.value, count: option.count })}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
