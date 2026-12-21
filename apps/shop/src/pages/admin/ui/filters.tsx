import type { ReactNode } from "react";
import { CalendarRange, ChevronDown } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, Checkbox, Chip, Field, Input, Popover, type Tone } from "@nb/ui";
import type { OrderStatus } from "@/entities/order";
import { DATE_PRESETS, datePresetRange, isInvertedRange } from "../model/filters";

const STATUS_TONE: Record<OrderStatus, Tone> = {
  pending_payment: "warning",
  confirmed: "info",
  processing: "info",
  shipped: "primary",
  out_for_delivery: "primary",
  delivered: "success",
  ready_for_pickup: "accent",
  collected: "success",
  cancelled: "neutral",
  returned: "neutral",
  partially_returned: "warning",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n();
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {t(`orders.status.${status}`)}
    </Badge>
  );
}

/** Multi-select filter: a button that opens a popover with one checkbox per option. */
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
  value: readonly V[];
  onChange: (value: V[]) => void;
}) {
  const { t, formatNumber } = useI18n();
  const toggle = (option: V) =>
    onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option]);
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

/** "From / to" date filter (yyyy-mm-dd values) with quick ranges, in a popover. */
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
      label={t("admin.filter.dateLabel")}
      align="end"
      panelClassName="w-72 p-3"
      trigger={(props, open) => (
        <Button
          variant="secondary"
          icon={<CalendarRange />}
          {...props}
          className={cn(active && "border-primary/50 bg-primary-soft/40")}
        >
          {t("admin.filter.date")}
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
            {t("admin.filter.presets")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DATE_PRESETS.map((preset) => (
              <Button
                key={preset}
                variant="soft"
                size="sm"
                onClick={() => onChange(datePresetRange(preset, new Date()))}
              >
                {t(`admin.filter.${preset}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("admin.filter.from")}>
            <Input
              type="date"
              inputSize="sm"
              value={from}
              max={to || undefined}
              onChange={(event) => onChange({ from: event.target.value, to })}
            />
          </Field>
          <Field label={t("admin.filter.to")}>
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
            {t("admin.filter.invalidRange")}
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

export interface ActiveFilter {
  id: string;
  label: string;
  onRemove: () => void;
}

/** Removable chips for the active filters plus "Clear filters" (nothing when none apply). */
export function ActiveFilterChips({
  filters,
  onClear,
}: {
  filters: readonly ActiveFilter[];
  onClear: () => void;
}) {
  const { t } = useI18n();
  if (!filters.length) return null;
  return (
    <>
      {filters.map((filter) => (
        <Chip
          key={filter.id}
          onRemove={filter.onRemove}
          removeLabel={t("admin.filter.remove", { label: filter.label })}
        >
          {filter.label}
        </Chip>
      ))}
      <Button variant="link" size="sm" onClick={onClear} className="text-xs">
        {t("admin.filter.clear")}
      </Button>
    </>
  );
}
