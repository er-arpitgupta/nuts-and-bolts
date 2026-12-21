import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, Checkbox, Popover } from "@nb/ui";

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
