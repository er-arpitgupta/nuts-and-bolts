import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@nb/platform/lib/cn";
import { FieldContext, useFieldProps } from "./field-context";

/**
 * Form controls. `<Field>` renders the label, hint and error and passes the ids to the control
 * inside it through context, so every input is labelled and announces its error (WCAG 3.3.1).
 */

export function Field({
  label,
  hint,
  error,
  required = false,
  className,
  labelHidden = false,
  children,
  id: idProp,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  className?: string;
  labelHidden?: boolean;
  id?: string;
  children: ReactNode;
}) {
  const generated = useId();
  const id = idProp ?? generated;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  const labelId = `${id}-label`;

  return (
    <FieldContext.Provider value={{ id, labelId, describedBy, invalid: Boolean(error), required }}>
      <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
        <label
          id={labelId}
          htmlFor={id}
          className={cn("text-sm font-medium text-fg", labelHidden && "sr-only")}
        >
          {label}
          {required && (
            <span className="ms-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {children}
        {hint && !error && (
          <p id={hintId} className="text-xs text-fg-subtle">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} className="animate-fade-in text-xs font-medium text-danger" role="alert">
            {error}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  );
}

export const controlClass =
  "w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-fg shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-70 aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/25 read-only:bg-surface-2";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Element shown inside the input at the start (e.g. a search icon). */
  startAdornment?: ReactNode;
  endAdornment?: ReactNode;
  inputSize?: "sm" | "md" | "lg";
  ref?: Ref<HTMLInputElement>;
}

const INPUT_HEIGHT = { sm: "h-8", md: "h-10", lg: "h-12 text-base" };

export function Input({
  className,
  startAdornment,
  endAdornment,
  inputSize = "md",
  ...props
}: InputProps) {
  const fieldProps = useFieldProps(props);
  const input = (
    <input
      {...props}
      {...fieldProps}
      className={cn(
        controlClass,
        INPUT_HEIGHT[inputSize],
        startAdornment && "ps-9",
        endAdornment && "pe-10",
        !startAdornment && !endAdornment && className
      )}
    />
  );
  if (!startAdornment && !endAdornment) return input;
  return (
    <div className={cn("relative flex items-center", className)}>
      {startAdornment && (
        <span className="pointer-events-none absolute start-3 flex text-fg-subtle [&_svg]:size-4">
          {startAdornment}
        </span>
      )}
      {input}
      {endAdornment && <span className="absolute end-1.5 flex items-center">{endAdornment}</span>}
    </div>
  );
}

export function Textarea({
  className,
  rows = 4,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  const fieldProps = useFieldProps(props);
  return (
    <textarea
      rows={rows}
      {...props}
      {...fieldProps}
      className={cn(controlClass, "field-sizing-content min-h-24 resize-y py-2", className)}
    />
  );
}

type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
  description?: ReactNode;
};

export function Checkbox({ label, description, className, ...props }: ChoiceProps) {
  const generated = useId();
  const id = props.id ?? generated;
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <input
        id={id}
        type="checkbox"
        {...props}
        className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-border-strong"
      />
      <label htmlFor={id} className="cursor-pointer text-sm leading-5 text-fg select-none">
        {label}
        {description && <span className="block text-xs text-fg-subtle">{description}</span>}
      </label>
    </div>
  );
}

export function Radio({ label, description, className, ...props }: ChoiceProps) {
  const generated = useId();
  const id = props.id ?? generated;
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <input id={id} type="radio" {...props} className="mt-0.5 size-4 shrink-0 cursor-pointer" />
      <label htmlFor={id} className="cursor-pointer text-sm leading-5 text-fg select-none">
        {label}
        {description && <span className="block text-xs text-fg-subtle">{description}</span>}
      </label>
    </div>
  );
}

/** Accessible on/off switch (role="switch"). */
export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  className,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <label htmlFor={id} className="cursor-pointer text-sm text-fg">
        <span className="font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-fg-subtle">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "bg-primary" : "bg-surface-3"
        )}
      >
        <span
          className={cn(
            "inline-block size-5 rounded-full bg-white shadow-card transition-transform duration-200 ease-(--ease-spring)",
            checked
              ? "translate-x-5.5 rtl:-translate-x-5.5"
              : "translate-x-0.5 rtl:-translate-x-0.5"
          )}
        />
      </button>
    </div>
  );
}
