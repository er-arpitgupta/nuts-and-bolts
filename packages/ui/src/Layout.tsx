import type { HTMLAttributes } from "react";
import { cn } from "@nb/platform/lib/cn";

/** Standard page width and vertical rhythm. Every page renders its content inside one. */
export function PageContainer({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("container-page animate-fade-in py-6 md:py-10", className)} {...props} />
  );
}

/** Section heading row with optional "View all" style action. */
export function SectionHeader({
  title,
  description,
  action,
  className,
  id,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div className={cn("mb-5 flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        <h2 id={id} className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
