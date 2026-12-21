import type { ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";

/**
 * Disclosure built on <details>/<summary>: keyboard and screen-reader support come from the
 * platform, and the height animates with `interpolate-size` where supported.
 */
export function Accordion({
  items,
  className,
}: {
  items: Array<{ id: string; title: ReactNode; content: ReactNode; defaultOpen?: boolean }>;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "divide-y divide-border rounded-2xl border border-border bg-surface",
        className
      )}
    >
      {items.map((item) => (
        <details
          key={item.id}
          id={item.id}
          open={item.defaultOpen}
          className="group [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden [&::details-content]:transition-[height,content-visibility] [&::details-content]:transition-discrete [&::details-content]:duration-300 open:[&::details-content]:h-auto"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-start font-medium text-fg marker:hidden hover:bg-surface-2/60 [&::-webkit-details-marker]:hidden">
            {item.title}
            <ChevronDown
              className="size-4 shrink-0 text-fg-subtle transition-transform duration-300 group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="px-5 pb-5 text-sm leading-relaxed text-fg-muted">{item.content}</div>
        </details>
      ))}
    </div>
  );
}

/** Horizontal progress steps (checkout). */
export function Steps({
  steps,
  current,
  className,
}: {
  steps: ReactNode[];
  current: number;
  className?: string;
}) {
  return (
    <ol className={cn("flex items-center gap-2", className)}>
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={index}
            className="flex min-w-0 flex-1 items-center gap-2"
            aria-current={active ? "step" : undefined}
          >
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors duration-300",
                done && "bg-primary text-primary-fg",
                active && "bg-primary-soft text-primary-soft-fg ring-2 ring-primary",
                !done && !active && "bg-surface-2 text-fg-subtle"
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
            </span>
            <span
              className={cn(
                "truncate text-sm",
                active ? "font-semibold text-fg" : "text-fg-muted",
                "max-sm:sr-only"
              )}
            >
              {step}
            </span>
            {index < steps.length - 1 && (
              <span
                className={cn(
                  "h-px min-w-4 flex-1 transition-colors duration-500",
                  done ? "bg-primary" : "bg-border"
                )}
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Vertical event history (order timeline, quote conversation). */
export function Timeline({
  items,
  className,
}: {
  items: Array<{
    id: string;
    title: ReactNode;
    meta?: ReactNode;
    body?: ReactNode;
    icon?: ReactNode;
    tone?: "primary" | "success" | "warning" | "danger" | "neutral";
  }>;
  className?: string;
}) {
  const toneClass = {
    primary: "bg-primary-soft text-primary-soft-fg",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    neutral: "bg-surface-2 text-fg-muted",
  };
  return (
    <ol className={cn("relative flex flex-col gap-5", className)}>
      {items.map((item, index) => (
        <li key={item.id} className="relative flex gap-3">
          {index < items.length - 1 && (
            <span
              className="absolute start-3.5 top-8 -bottom-5 w-px bg-border"
              aria-hidden="true"
            />
          )}
          <span
            className={cn(
              "relative grid size-7 shrink-0 place-items-center rounded-full [&_svg]:size-3.5",
              toneClass[item.tone ?? "neutral"]
            )}
            aria-hidden="true"
          >
            {item.icon}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-sm font-medium text-fg">{item.title}</p>
            {item.meta && <p className="text-xs text-fg-subtle">{item.meta}</p>}
            {item.body && <div className="mt-1.5 text-sm text-fg-muted">{item.body}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
