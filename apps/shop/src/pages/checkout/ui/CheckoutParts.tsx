import { useId, type ReactNode, type Ref } from "react";
import { cn } from "@nb/platform/lib/cn";

/** A titled card of a checkout step. The heading takes focus when the step opens. */
export function StepSection({
  title,
  description,
  children,
  action,
  headingRef,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id={id}
            ref={headingRef}
            tabIndex={headingRef ? -1 : undefined}
            className="text-lg font-semibold text-fg focus:outline-none"
          >
            {title}
          </h2>
          {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}
