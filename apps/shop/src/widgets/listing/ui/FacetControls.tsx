import { useId, useState, type ReactNode } from "react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Input } from "@nb/ui";
import { toggleValue } from "../model/params";
import { usePendingValue } from "../model/usePendingValue";

/** Titled group of filter controls. */
export function FilterSection({
  title,
  children,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className={cn("border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0", className)}
    >
      <h3 id={id} className="mb-3 text-sm font-semibold text-fg">
        {title}
      </h3>
      {children}
    </div>
  );
}

export interface FacetChoice {
  value: string;
  label: string;
  count: number;
}

const rowClass =
  "flex cursor-pointer items-center gap-2.5 rounded-md py-1 text-sm text-fg transition-colors hover:text-primary has-disabled:cursor-not-allowed has-disabled:opacity-50 has-disabled:hover:text-fg";

/** Checkbox list with counts; optionally searchable and collapsed to the first `initial` options. */
export function FacetCheckboxList({
  options,
  selected: committed,
  onChange,
  searchLabel,
  initial = 6,
}: {
  options: FacetChoice[];
  selected: readonly string[];
  onChange: (values: string[]) => void;
  searchLabel?: string;
  initial?: number;
}) {
  const { t, formatNumber } = useI18n();
  const [selected, setSelected] = usePendingValue(committed);
  const [expanded, setExpanded] = useState(false);
  const [term, setTerm] = useState("");
  const toggle = (value: string) => {
    const next = toggleValue(selected, value);
    setSelected(next);
    onChange(next);
  };
  const needle = term.trim().toLowerCase();
  const matching = needle
    ? options.filter((option) => option.label.toLowerCase().includes(needle))
    : options;
  const collapsed = !expanded && !needle;
  const visible = collapsed
    ? matching.filter((option, index) => index < initial || selected.includes(option.value))
    : matching;
  const hidden = matching.length - visible.length;

  return (
    <div className="flex flex-col gap-2">
      {searchLabel && options.length > initial && (
        <Input
          type="search"
          inputSize="sm"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder={searchLabel}
          aria-label={searchLabel}
          className="mb-1"
        />
      )}
      <ul className="flex flex-col">
        {visible.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <li key={option.value}>
              <label className={rowClass}>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && option.count === 0}
                  onChange={() => toggle(option.value)}
                  className="size-4 shrink-0 cursor-pointer rounded border-border-strong disabled:cursor-not-allowed"
                />
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                <span className="text-xs text-fg-subtle tabular-nums">
                  {formatNumber(option.count)}
                </span>
              </label>
            </li>
          );
        })}
        {needle && matching.length === 0 && (
          <li className="py-1 text-sm text-fg-subtle">{t("catalog.filter.noMatches")}</li>
        )}
      </ul>
      {!needle && options.length > initial && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={!collapsed}
          className="w-max cursor-pointer text-sm font-medium text-primary hover:underline"
        >
          {collapsed ? t("catalog.filter.showMore", { count: hidden }) : t("common.showLess")}
        </button>
      )}
    </div>
  );
}

/** Single-choice list (radio buttons) with counts. */
export function FacetRadioList<V extends string | number>({
  name,
  options,
  value: committed,
  onChange,
}: {
  name: string;
  options: Array<{ value: V; label: ReactNode; count?: number }>;
  value: V;
  onChange: (value: V) => void;
}) {
  const { formatNumber } = useI18n();
  const [value, setValue] = usePendingValue(committed);
  return (
    <ul className="flex flex-col">
      {options.map((option) => (
        <li key={String(option.value)}>
          <label className={rowClass}>
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              disabled={option.value !== value && option.count === 0}
              onChange={() => {
                setValue(option.value);
                onChange(option.value);
              }}
              className="size-4 shrink-0 cursor-pointer disabled:cursor-not-allowed"
            />
            <span className="flex min-w-0 flex-1 items-center gap-2">{option.label}</span>
            {option.count !== undefined && (
              <span className="text-xs text-fg-subtle tabular-nums">
                {formatNumber(option.count)}
              </span>
            )}
          </label>
        </li>
      ))}
    </ul>
  );
}
