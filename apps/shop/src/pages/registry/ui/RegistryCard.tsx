import { Link } from "react-router";
import { CalendarDays, MapPin } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Progress } from "@nb/ui";
import { daysUntil, registryPath, registryProgress, type Registry } from "@/entities/registry";
import { EVENT_ICONS, eventDay } from "../model/events";

/** "In 12 days", "Today!" or "This event has passed". */
export function Countdown({ eventDate, now }: { eventDate: string; now: Date }) {
  const { t } = useI18n();
  const days = daysUntil(eventDate, now);
  if (days === null) return null;
  return days < 0 ? (
    <Badge>{t("registry.passed")}</Badge>
  ) : (
    <Badge tone={days <= 14 ? "accent" : "primary"}>
      {t("registry.countdown", { count: days })}
    </Badge>
  );
}

/** A registry in the search results (the whole card opens it). */
export function RegistryCard({ registry, now }: { registry: Registry; now: Date }) {
  const { t, formatDate } = useI18n();
  const Icon = EVENT_ICONS[registry.eventType];
  const progress = registryProgress(registry);
  return (
    <article className="group relative flex h-full animate-fade-up flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-card transition-[box-shadow,transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <span
          className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-soft-fg"
          aria-hidden="true"
        >
          <Icon className="size-5" />
        </span>
        <Countdown eventDate={registry.eventDate} now={now} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          {t(`registry.event.${registry.eventType}`)}
        </p>
        <h2 className="mt-1 text-lg font-semibold text-fg">
          <Link
            to={registryPath(registry.id)}
            className="after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {registry.title}
          </Link>
        </h2>
        <p className="text-sm text-fg-muted">
          {t("registry.detail.hostedBy", { hosts: registry.hosts })}
        </p>
      </div>
      <ul className="flex flex-col gap-1 text-sm text-fg-muted">
        <li className="flex items-center gap-2">
          <CalendarDays className="size-4 text-fg-subtle" aria-hidden="true" />
          <time dateTime={registry.eventDate}>
            {formatDate(eventDay(registry.eventDate), "long")}
          </time>
        </li>
        {registry.city && (
          <li className="flex items-center gap-2">
            <MapPin className="size-4 text-fg-subtle" aria-hidden="true" />
            {registry.city}
          </li>
        )}
      </ul>
      <div className="mt-auto flex flex-col gap-1.5 pt-1">
        <div className="flex justify-between text-xs text-fg-muted">
          <span>{t("registry.gifts", { count: registry.items.length })}</span>
          <span className="tabular-nums">
            {t("registry.progress", { purchased: progress.purchased, wanted: progress.wanted })}
          </span>
        </div>
        <Progress
          value={progress.purchased}
          max={Math.max(progress.wanted, 1)}
          tone="success"
          label={t("registry.progressLabel", { title: registry.title })}
          className="h-1.5"
        />
      </div>
    </article>
  );
}
