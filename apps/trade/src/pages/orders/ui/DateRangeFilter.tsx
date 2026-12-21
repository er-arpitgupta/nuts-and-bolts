import { CalendarRange, ChevronDown } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button, Field, Input, Popover } from "@nb/ui";
import { DATE_PRESETS, datePresetRange, isInvertedRange } from "../model/orders-list";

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
  const inverted = isInvertedRange(from, to);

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
        {inverted && (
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
