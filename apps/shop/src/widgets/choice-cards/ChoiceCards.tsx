import { useId, type ChangeEvent, type ReactNode } from "react";
import { cn } from "@nb/platform/lib/cn";

/**
 * A native radio button styled as a selectable card. Group cards in a <ChoiceGroup> (fieldset),
 * so arrow keys move between them and screen readers announce the group and its error.
 */
export function RadioCard({
  name,
  value,
  checked,
  onChange,
  disabled = false,
  id,
  children,
  aside,
  className,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  id?: string;
  /** Phrasing content only (spans): it lives inside the <label>. */
  children: ReactNode;
  /** Shown at the end of the card (price, badge). */
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs transition-[border-color,background-color,box-shadow] duration-150 hover:border-border-strong",
        "has-checked:border-primary has-checked:bg-primary-soft/40 has-checked:ring-1 has-checked:ring-primary",
        "has-disabled:cursor-not-allowed has-disabled:bg-surface-2/60 has-disabled:hover:border-border",
        className
      )}
    >
      <input
        type="radio"
        id={id}
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="mt-0.5 size-4 shrink-0 cursor-pointer disabled:cursor-not-allowed"
      />
      <span className={cn("block min-w-0 flex-1", disabled && "opacity-70")}>{children}</span>
      {aside && <span className="shrink-0 text-end text-sm font-semibold text-fg">{aside}</span>}
    </label>
  );
}

/** A group of radio cards with an accessible name and an error message. */
export function ChoiceGroup({
  legend,
  error,
  id,
  className,
  legendHidden = false,
  children,
}: {
  legend: ReactNode;
  error?: string;
  /** Focus target for the error summary. */
  id?: string;
  className?: string;
  legendHidden?: boolean;
  children: ReactNode;
}) {
  const errorId = useId();
  return (
    <fieldset
      id={id}
      aria-describedby={error ? errorId : undefined}
      data-invalid={error ? "true" : undefined}
      tabIndex={-1}
      className="min-w-0 rounded-xl focus-visible:outline-none"
    >
      <legend className={cn("mb-2 text-sm font-medium text-fg", legendHidden && "sr-only")}>
        {legend}
      </legend>
      <div className={cn("grid gap-3", className)}>{children}</div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-2 animate-fade-in text-sm font-medium text-danger"
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}
