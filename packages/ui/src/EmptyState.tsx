import type { ReactNode } from "react";
import { AlertTriangle, PackageOpen } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button } from "./Button";

/** Empty, error and "nothing found" states with an optional call to action. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = "default",
  compact = false,
  className,
  titleAs: Heading = "h2",
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  tone?: "default" | "error";
  compact?: boolean;
  className?: string;
  /** Use "h1" when the state replaces a whole page (404, 403, crash). */
  titleAs?: "h1" | "h2" | "h3";
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex animate-fade-up flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface/60 text-center",
        compact ? "gap-2 px-4 py-8" : "gap-3 px-6 py-14",
        className
      )}
    >
      <span
        className={cn(
          "grid place-items-center rounded-2xl [&_svg]:size-6",
          compact ? "size-10" : "size-14",
          tone === "error" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary-soft-fg"
        )}
        aria-hidden="true"
      >
        {icon ?? (tone === "error" ? <AlertTriangle /> : <PackageOpen />)}
      </span>
      <Heading className={cn("font-semibold text-fg", compact ? "text-base" : "text-lg")}>
        {title}
      </Heading>
      {description && <p className="max-w-md text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  onRetry,
  title,
  description,
}: {
  onRetry?: () => void;
  title?: ReactNode;
  description?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <EmptyState
      tone="error"
      title={title ?? t("state.errorTitle")}
      description={description ?? t("state.errorBody")}
      action={onRetry && <Button onClick={onRetry}>{t("common.retry")}</Button>}
    />
  );
}
