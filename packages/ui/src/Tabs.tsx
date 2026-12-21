import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@nb/platform/lib/cn";

/** Arrow keys move between items (wrapping); Home/End jump to the ends. */
function rovingKeyDown(
  event: KeyboardEvent<HTMLElement>,
  count: number,
  current: number,
  select: (index: number) => void
) {
  const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
  const next = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[
    event.key
  ];
  if (next !== undefined) {
    event.preventDefault();
    select((current + next + count) % count);
  } else if (event.key === "Home") {
    event.preventDefault();
    select(0);
  } else if (event.key === "End") {
    event.preventDefault();
    select(count - 1);
  }
}

export interface TabItem<V extends string> {
  value: V;
  label: ReactNode;
  badge?: ReactNode;
  content?: ReactNode;
}

/** WAI-ARIA tabs with automatic activation. Panels render only for the active tab. */
export function Tabs<V extends string>({
  tabs,
  value,
  onValueChange,
  label,
  className,
  listClassName,
}: {
  tabs: Array<TabItem<V>>;
  value: V;
  onValueChange: (value: V) => void;
  label: string;
  className?: string;
  listClassName?: string;
}) {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const index = Math.max(
    tabs.findIndex((tab) => tab.value === value),
    0
  );
  const active = tabs[index];

  const select = (nextIndex: number) => {
    const tab = tabs[nextIndex];
    if (!tab) return;
    onValueChange(tab.value);
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus();
  };

  return (
    <div className={className}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        className={cn(
          "scrollbar-none flex gap-1 overflow-x-auto border-b border-border",
          listClassName
        )}
      >
        {tabs.map((tab, tabIndex) => {
          const selected = tabIndex === index;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              id={`${id}-tab-${tab.value}`}
              aria-selected={selected}
              aria-controls={`${id}-panel-${tab.value}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onValueChange(tab.value)}
              onKeyDown={(event) => rovingKeyDown(event, tabs.length, index, select)}
              className={cn(
                "relative -mb-px inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors",
                selected
                  ? "border-primary text-fg"
                  : "border-transparent text-fg-muted hover:border-border-strong hover:text-fg"
              )}
            >
              {tab.label}
              {tab.badge}
            </button>
          );
        })}
      </div>
      {active?.content !== undefined && (
        <div
          role="tabpanel"
          id={`${id}-panel-${active.value}`}
          aria-labelledby={`${id}-tab-${active.value}`}
          tabIndex={0}
          className="animate-fade-in pt-5 focus-visible:outline-none"
        >
          {active.content}
        </div>
      )}
    </div>
  );
}

/** Mutually exclusive options shown as a pill group (role="radiogroup"). */
export function SegmentedControl<V extends string>({
  options,
  value,
  onValueChange,
  label,
  size = "md",
  className,
}: {
  options: Array<{ value: V; label: ReactNode; icon?: ReactNode; title?: string }>;
  value: V;
  onValueChange: (value: V, event?: { x: number; y: number }) => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const index = Math.max(
    options.findIndex((option) => option.value === value),
    0
  );
  const ref = useRef<HTMLDivElement>(null);
  const select = (nextIndex: number) => {
    const option = options[nextIndex];
    if (!option) return;
    onValueChange(option.value);
    ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]?.focus();
  };
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex rounded-lg border border-border bg-surface-2 p-0.5", className)}
    >
      {options.map((option, optionIndex) => {
        const checked = optionIndex === index;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.title}
            title={option.title}
            tabIndex={checked ? 0 : -1}
            onClick={(event) => onValueChange(option.value, { x: event.clientX, y: event.clientY })}
            onKeyDown={(event) => rovingKeyDown(event, options.length, index, select)}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md font-medium transition-all duration-200 [&_svg]:size-4",
              size === "sm" ? "h-7 px-2 text-xs" : "h-8 px-3 text-sm",
              checked ? "bg-surface text-fg shadow-card" : "text-fg-muted hover:text-fg"
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
