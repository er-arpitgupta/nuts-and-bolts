import { useId, type ChangeEvent, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import type { Address } from "@/entities/user";

/**
 * A native radio button styled as a selectable card. Group cards in a <fieldset> with a <legend>,
 * so arrow keys move between them and screen readers announce the group.
 */
export function RadioCard({
  name,
  value,
  checked,
  onChange,
  disabled = false,
  describedBy,
  children,
  className,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  describedBy?: string;
  /** Phrasing content only (spans), since it lives inside the <label>. */
  children: ReactNode;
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
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        aria-describedby={describedBy}
        className="mt-0.5 size-4 shrink-0 cursor-pointer disabled:cursor-not-allowed"
      />
      <span className={cn("block min-w-0 flex-1", disabled && "opacity-70")}>{children}</span>
    </label>
  );
}

/** Address as lines of text (spans, so it can sit inside a radio card label). */
export function AddressLines({ address, className }: { address: Address; className?: string }) {
  const cityLine = [address.city, [address.region, address.postalCode].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");
  return (
    <span className={cn("block text-sm leading-6 text-fg-muted", className)}>
      <span className="block font-medium text-fg">{address.name}</span>
      {address.company && <span className="block">{address.company}</span>}
      <span className="block">{[address.line1, address.line2].filter(Boolean).join(", ")}</span>
      <span className="block">{[cityLine, address.country].filter(Boolean).join(" · ")}</span>
      {address.phone && <span className="block tabular-nums">{address.phone}</span>}
    </span>
  );
}

/** Section of a checkout step: a titled card with an optional action (e.g. "Edit"). */
export function StepSection({
  title,
  description,
  children,
  id,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  id?: string;
  action?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id ? `${id}-title` : undefined}
      className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id ? `${id}-title` : undefined} className="text-base font-semibold text-fg">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** A group of radio cards with an accessible name and an error message. */
export function ChoiceGroup({
  labelledBy,
  error,
  className,
  children,
}: {
  labelledBy: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  const errorId = useId();
  return (
    <fieldset
      aria-labelledby={labelledBy}
      aria-describedby={error ? errorId : undefined}
      data-invalid={error ? "true" : undefined}
      tabIndex={-1}
      className="min-w-0 rounded-xl focus-visible:outline-none"
    >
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

/** Dashed card that opens the "new address" dialog, shown after the address cards. */
export function AddAddressCard({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong p-4 text-sm font-medium text-fg-muted transition-colors hover:border-primary hover:bg-primary-soft/40 hover:text-primary"
    >
      <span className="grid size-9 place-items-center rounded-full bg-surface-2">
        <Plus className="size-4" aria-hidden="true" />
      </span>
      {label}
    </button>
  );
}
