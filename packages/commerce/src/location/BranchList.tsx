import { useState } from "react";
import { ChevronDown, Clock, ExternalLink, MapPin, Phone, Star } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Popover, SectionHeader, buttonVariants } from "@nb/ui";
import { BRANCHES, isOpenNow, type Branch } from "./branches";
import { currentTime, formatHours, mapsUrl, regionName, WEEK_ORDER, weekdayName } from "./hours";

function BranchCard({ branch, now, preferred }: { branch: Branch; now: Date; preferred: boolean }) {
  const { t, locale } = useI18n();
  const open = isOpenNow(branch, now);
  const today = now.getDay();
  const todayHours = formatHours(branch.hours[today], locale);

  return (
    <li
      className={cn(
        "flex animate-fade-up flex-col gap-3 rounded-2xl border bg-surface p-5 shadow-card",
        preferred ? "border-primary/50 ring-2 ring-primary/15" : "border-border"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-fg">{branch.name}</h3>
          {preferred && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-primary">
              <Star className="size-3.5 fill-current" aria-hidden="true" />
              {t("contact.branches.yourBranch")}
            </p>
          )}
        </div>
        <Badge tone={open ? "success" : "neutral"} dot>
          {open ? t("contact.branches.open") : t("contact.branches.closed")}
        </Badge>
      </div>

      <address className="flex items-start gap-2 text-sm text-fg-muted not-italic">
        <MapPin className="mt-0.5 size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        <span>
          {branch.line1}
          <br />
          {branch.city}, {branch.region} {branch.postalCode}
          <br />
          {regionName(branch.country, locale)}
        </span>
      </address>
      <p className="flex items-center gap-2 text-sm">
        <Phone className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        <a
          href={`tel:${branch.phone.replace(/[^\d+]/g, "")}`}
          className="font-medium text-fg tabular-nums hover:text-primary hover:underline"
        >
          {branch.phone}
        </a>
      </p>
      <p className="flex items-center gap-2 text-sm text-fg-muted">
        <Clock className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        {todayHours
          ? t("contact.branches.today", { hours: todayHours })
          : t("contact.branches.closedToday")}
      </p>

      <Popover
        label={t("contact.branches.hoursFor", { branch: branch.name })}
        align="start"
        matchWidth="min"
        className="mt-auto w-full"
        panelClassName="min-w-56 p-3 text-sm"
        trigger={(props, expanded) => (
          <button
            {...props}
            type="button"
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-surface-2/60 px-3 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2"
          >
            {t("contact.branches.allHours")}
            <ChevronDown
              className={cn(
                "size-4 text-fg-subtle transition-transform duration-200",
                expanded && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
        )}
      >
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {WEEK_ORDER.map((day) => {
            const hours = formatHours(branch.hours[day], locale);
            return (
              <div key={day} className={cn("contents", day === today && "font-semibold text-fg")}>
                <dt className={cn(day === today ? "text-fg" : "text-fg-muted")}>
                  {weekdayName(day, locale)}
                </dt>
                <dd
                  className={cn(
                    "text-end tabular-nums",
                    day === today ? "text-fg" : "text-fg-muted"
                  )}
                >
                  {hours ?? t("contact.branches.closedDay")}
                </dd>
              </div>
            );
          })}
        </dl>
      </Popover>

      <a
        href={mapsUrl(branch)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({
          variant: "secondary",
          size: "sm",
          className: "w-full",
        })}
      >
        {t("contact.branches.directions")}
        <ExternalLink aria-hidden="true" />
        <span className="sr-only">{t("contact.branches.newTab")}</span>
      </a>
    </li>
  );
}

/**
 * Branch locations (`#branches`, linked from the footer) with live open/closed status; the
 * customer's preferred branch comes first.
 */
export function BranchList({ preferredId = null }: { preferredId?: string | null }) {
  const { t } = useI18n();
  const [now] = useState(currentTime);
  const date = new Date(now);
  const branches = [...BRANCHES].sort(
    (a, b) => Number(b.id === preferredId) - Number(a.id === preferredId)
  );

  return (
    <section id="branches" aria-labelledby="branches-title" className="mt-16 scroll-mt-28">
      <SectionHeader
        id="branches-title"
        title={t("contact.branches.title")}
        description={t("contact.branches.description", { count: BRANCHES.length })}
      />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {branches.map((branch) => (
          <BranchCard
            key={branch.id}
            branch={branch}
            now={date}
            preferred={branch.id === preferredId}
          />
        ))}
      </ul>
    </section>
  );
}
