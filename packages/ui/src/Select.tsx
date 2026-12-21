import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useFieldContext, useFieldProps } from "./field-context";
import { FloatingPanel } from "./FloatingPanel";
import { controlClass } from "./Form";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
  /** Language of the label, e.g. for language names written in their own script. */
  lang?: string;
}

export interface SelectProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  /** Shown while `value` matches no option. */
  placeholder?: string;
  selectSize?: "sm" | "md";
  className?: string;
  id?: string;
  /** Submits the value with a surrounding form (hidden input). */
  name?: string;
  disabled?: boolean;
  required?: boolean;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

const TYPEAHEAD_RESET_MS = 600;

/**
 * Custom single-select (WAI-ARIA "select-only combobox"). Focus stays on the button while
 * `aria-activedescendant` follows the highlighted option. Keys: arrows, Home/End, Enter or Space
 * to choose, Escape to close, and typing to jump to an option. The list opens in a floating panel
 * that is measured against the viewport, so it is never clipped and never runs off screen.
 */
export function Select<T extends string>({
  value,
  onValueChange,
  options,
  placeholder,
  selectSize = "md",
  className,
  name,
  disabled,
  "aria-label": ariaLabel,
  ...props
}: SelectProps<T>) {
  const field = useFieldContext();
  const fieldProps = useFieldProps(props);
  const generated = useId();
  const id = fieldProps.id ?? generated;
  const listId = `${id}-listbox`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const labelledBy = ariaLabel ? undefined : field?.labelId;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapper = useRef<HTMLDivElement>(null);
  const typeahead = useRef({ text: "", at: 0 });

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];
  const enabled = (index: number) => Boolean(options[index] && !options[index].disabled);

  /** Next enabled option from `from` in `direction`, or `from` when there is none. */
  const step = (from: number, direction: 1 | -1) => {
    for (let index = from + direction; index >= 0 && index < options.length; index += direction) {
      if (enabled(index)) return index;
    }
    return from;
  };
  const firstIndex = () => step(-1, 1);
  const lastIndex = () => step(options.length, -1);

  const show = (index = selectedIndex >= 0 ? selectedIndex : firstIndex()) => {
    setActive(index);
    setOpen(true);
  };
  const choose = (index: number) => {
    const option = options[index];
    if (option && !option.disabled && option.value !== value) onValueChange(option.value);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open && active >= 0) {
      document.getElementById(`${id}-option-${active}`)?.scrollIntoView?.({ block: "nearest" });
    }
  }, [open, active, id]);

  const match = (key: string) => {
    const now = Date.now();
    const buffer = typeahead.current;
    buffer.text = now - buffer.at > TYPEAHEAD_RESET_MS ? key : buffer.text + key;
    buffer.at = now;
    const text = buffer.text.toLocaleLowerCase();
    const start = open ? active : selectedIndex;
    for (let offset = 1; offset <= options.length; offset++) {
      const index = (start + offset + options.length) % options.length;
      if (enabled(index) && options[index]!.label.toLocaleLowerCase().startsWith(text)) {
        return index;
      }
    }
    return -1;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (open) setActive(step(active, 1));
        else show();
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!open) show();
        else if (event.altKey) choose(active);
        else setActive(step(active, -1));
        break;
      case "Home":
        event.preventDefault();
        show(firstIndex());
        break;
      case "End":
        event.preventDefault();
        show(lastIndex());
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (open) choose(active);
        else show();
        break;
      case "Escape":
        if (open) {
          // Keep a surrounding dialog open.
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const index = match(event.key);
          if (index >= 0) show(index);
        }
    }
  };

  return (
    <div
      ref={wrapper}
      className={cn("relative", className)}
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        id={id}
        role="combobox"
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-required={fieldProps.required || undefined}
        aria-invalid={fieldProps["aria-invalid"]}
        aria-describedby={fieldProps["aria-describedby"]}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={cn(
          controlClass,
          "flex cursor-pointer items-center gap-2 pe-9 text-start",
          selectSize === "sm" ? "h-8" : "h-10"
        )}
      >
        <span
          lang={selected?.lang}
          className={cn("min-w-0 flex-1 truncate", !selected && "text-fg-subtle")}
        >
          {selected?.label ?? placeholder ?? "\u00a0"}
        </span>
      </button>
      <ChevronDown
        className={cn(
          "pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle transition-transform duration-200",
          open && "rotate-180"
        )}
        aria-hidden="true"
      />
      {name && <input type="hidden" name={name} value={value} />}
      {open && (
        <FloatingPanel
          anchor={id}
          matchWidth="min"
          className="max-h-72 min-w-40 animate-scale-in overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-pop"
          // Keep focus on the combobox when the list (or its scrollbar) is pressed.
          onMouseDown={(event) => event.preventDefault()}
        >
          <ul
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            aria-labelledby={labelledBy}
            tabIndex={-1}
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex;
              return (
                // Keyboard selection happens on the combobox (aria-activedescendant).
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <li
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  lang={option.lang}
                  onClick={() => choose(index)}
                  onPointerMove={() => option.disabled || setActive(index)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-fg",
                    index === active && "bg-surface-2",
                    isSelected && "font-medium text-primary",
                    option.disabled && "cursor-not-allowed opacity-50"
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected && <Check className="size-4 shrink-0" aria-hidden="true" />}
                </li>
              );
            })}
          </ul>
        </FloatingPanel>
      )}
    </div>
  );
}
