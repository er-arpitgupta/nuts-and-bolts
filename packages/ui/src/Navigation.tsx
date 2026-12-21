import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowLeft, ChevronRight, Star } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";

/** Star rating (display only), e.g. 4.3 → four full stars and a 30% star. */
export function Rating({
  value,
  count,
  size = "sm",
  className,
}: {
  value: number;
  count?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const { t, formatNumber } = useI18n();
  const starSize = size === "sm" ? "size-3.5" : "size-4.5";
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        role="img"
        aria-label={t("rating.label", {
          rating: formatNumber(value, { maximumFractionDigits: 1 }),
        })}
        className="relative inline-flex"
      >
        <span className="flex text-border-strong" aria-hidden="true">
          {Array.from({ length: 5 }, (_, index) => (
            <Star key={index} className={cn(starSize, "fill-current")} />
          ))}
        </span>
        <span
          className="absolute inset-y-0 start-0 flex overflow-hidden text-amber-400"
          style={{ width: `${Math.min(Math.max(value / 5, 0), 1) * 100}%` }}
          aria-hidden="true"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <Star key={index} className={cn(starSize, "shrink-0 fill-current")} />
          ))}
        </span>
      </span>
      {count !== undefined && (
        <span className="text-xs text-fg-subtle tabular-nums">({formatNumber(count)})</span>
      )}
    </span>
  );
}

export interface Crumb {
  label: ReactNode;
  to?: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t("common.breadcrumb")} className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-1 text-sm text-fg-subtle">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <Fragment key={index}>
              <li className="min-w-0">
                {item.to && !last ? (
                  <Link to={item.to} className="truncate rounded hover:text-fg hover:underline">
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current={last ? "page" : undefined}
                    className={cn("truncate", last && "font-medium text-fg")}
                  >
                    {item.label}
                  </span>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" className="flex">
                  <ChevronRight className="size-3.5 flip-rtl" />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/** Page title block: optional breadcrumbs or back link, title, description and actions. */
export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  back,
  badge,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Crumb[];
  back?: { to: string; label: string };
  badge?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-3", className)}>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      {back && (
        <Link
          to={back.to}
          className="inline-flex w-max items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg"
        >
          <ArrowLeft className="size-4 flip-rtl" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{title}</h1>
            {badge}
          </div>
          {description && (
            <p className="mt-1.5 max-w-3xl text-sm text-fg-muted sm:text-base">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
