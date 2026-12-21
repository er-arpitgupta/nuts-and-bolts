import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";

/**
 * Quantity input with − / + buttons. Typing is free; the value is committed (normalised by
 * `normalize`, e.g. to whole packs and the MOQ) on blur or Enter, so editing never removes a line.
 */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 9999,
  step = 1,
  normalize,
  label,
  size = "md",
  disabled = false,
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Turns raw input into a valid value (null = invalid, keep the current value). */
  normalize?: (raw: string) => number | null;
  label: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(String(value));
  const [previousValue, setPreviousValue] = useState(value);
  if (value !== previousValue) {
    setPreviousValue(value);
    setDraft(String(value));
  }

  const clamp = (raw: string) => {
    if (!raw.trim()) return null;
    if (normalize) return normalize(raw);
    const number = Math.floor(Number(raw));
    if (!Number.isFinite(number)) return null;
    const stepped = Math.ceil(number / step) * step;
    return Math.min(Math.max(stepped, min), max);
  };

  const commit = (raw: string) => {
    const next = clamp(raw);
    if (next === null || next === value) setDraft(String(value));
    else onChange(next);
  };

  const height = size === "sm" ? "h-8" : "h-10";
  const button =
    "grid aspect-square h-full shrink-0 cursor-pointer place-items-center rounded-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-3.5";

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-border bg-surface p-0.5 shadow-xs focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/20",
        height,
        disabled && "opacity-60",
        className
      )}
    >
      <button
        type="button"
        className={button}
        aria-label={t("common.decrease")}
        disabled={disabled || value - step < min}
        onClick={() => onChange(Math.max(value - step, min))}
      >
        <Minus aria-hidden="true" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label={label}
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, ""))}
        onBlur={(event) => commit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit(event.currentTarget.value);
          }
        }}
        className="h-full w-12 min-w-0 bg-transparent text-center text-sm font-medium text-fg tabular-nums focus:outline-none"
      />
      <button
        type="button"
        className={button}
        aria-label={t("common.increase")}
        disabled={disabled || value + step > max}
        onClick={() => onChange(Math.min(value + step, max))}
      >
        <Plus aria-hidden="true" />
      </button>
    </div>
  );
}
