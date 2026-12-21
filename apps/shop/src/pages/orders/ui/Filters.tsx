import type { ReactNode } from "react";
import { CalendarRange, ChevronDown } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Badge, Button, Checkbox, Field, Input, Popover } from "@nb/ui";
import { DATE_PRESETS, datePresetRange, isInvertedRange } from "../model/orders-list";

/** Button with a popover of checkboxes (e.g. order statuses). */
export function MultiSelectFilter<V extends string>({
  label,
  groupLabel,
  icon,
  options,
  value,
  onChange,
}: {
  label: string;
  groupLabel: string;
  icon?: ReactNode;
  options: Array<{ value: V; label: ReactNode; count?: number }>;
  value: readonly string[];
  onChange: (value: V[]) => void;
}) {
  const { t, formatNumber } = useI18n();
  const toggle = (option: V) =>
    onChange(
      (value.includes(option)
        ? value.filter((item) => item !== option)
        : [...value, option]
      ).filter((item): item is V => options.some((entry) => entry.value === item))
    );
  return (
    <Popover
      label={groupLabel}
      align="start"
      panelClassName="w-64 p-2"
      trigger={(props, open) => (
        <Button
          variant="secondary"
          icon={icon}
          {...props}
          className={cn(value.length > 0 && "border-primary/50 bg-primary-soft/40")}
        >
          {label}
          {value.length > 0 && (
            <Badge tone="primary" className="px-1.5 py-0">
              {formatNumber(value.length)}
            </Badge>
          )}
          <ChevronDown
            className={cn("transition-transform duration-200", open && "rotate-180")}
            aria-hidden="true"
          />
        </Button>
      )}
    >
      <fieldset>
        <legend className="px-2 pt-1 pb-2 text-xs font-medium tracking-wide text-fg-subtle uppercase">
          {groupLabel}
        </legend>
        <div className="flex flex-col">
          {options.map((option) => (
            <div
              key={option.value}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-surface-2"
            >
              <Checkbox
                label={option.label}
                checked={value.includes(option.value)}
                onChange={() => toggle(option.value)}
                className="flex-1"
              />
              {option.count !== undefined && (
                <span className="text-xs text-fg-subtle tabular-nums">
                  {formatNumber(option.count)}
                </span>
              )}
            </div>
          ))}
        </div>
      </fieldset>
      {value.length > 0 && (
        <div className="mt-1 border-t border-border px-1 pt-2">
          <Button variant="ghost" size="sm" onClick={() => onChange([])} className="w-full">
            {t("common.clear")}
          </Button>
        </div>
      )}
    </Popover>
  );
}

/** "From / to" order date filter with quick ranges. */
export function DateRangeFilter({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}) {
  const { t } = useI18n();
  const active = Boolean(from || to);
  return (
    <Popover
      label={t("orders.filter.dateLabel")}
      align="end"
      panelClassName="w-72 p-3"
      trigger={(props, open) => (
        <Button
          variant="secondary"
          icon={<CalendarRange />}
          {...props}
          className={cn(active && "border-primary/50 bg-primary-soft/40")}
        >
          {t("orders.filter.date")}
          {active && <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />}
          <ChevronDown
            className={cn("transition-transform duration-200", open && "rotate-180")}
            aria-hidden="true"
          />
        </Button>
      )}
    >
      <div className="flex flex-col gap-3">
        <div>
          <p className="mb-1.5 text-xs font-medium tracking-wide text-fg-subtle uppercase">
            {t("orders.filter.presets")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DATE_PRESETS.map((preset) => (
              <Button
                key={preset}
                variant="soft"
                size="sm"
                onClick={() => onChange(datePresetRange(preset, new Date()))}
              >
                {t(`orders.filter.${preset}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("orders.filter.from")}>
            <Input
              type="date"
              inputSize="sm"
              value={from}
              max={to || undefined}
              onChange={(event) => onChange({ from: event.target.value, to })}
            />
          </Field>
          <Field label={t("orders.filter.to")}>
            <Input
              type="date"
              inputSize="sm"
              value={to}
              min={from || undefined}
              onChange={(event) => onChange({ from, to: event.target.value })}
            />
          </Field>
        </div>
        {isInvertedRange(from, to) && (
          <p role="alert" className="text-xs font-medium text-danger">
            {t("orders.filter.invalidRange")}
          </p>
        )}
        {active && (
          <Button variant="ghost" size="sm" onClick={() => onChange({ from: "", to: "" })}>
            {t("common.clear")}
          </Button>
        )}
      </div>
    </Popover>
  );
}
