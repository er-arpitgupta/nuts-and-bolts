import { Check, ChevronDown, Clock, ExternalLink, MapPin, Phone, Star } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, buttonVariants } from "@nb/ui";
import { telHref } from "@nb/commerce/contact";
import {
  WEEK_ORDER,
  formatHours,
  isOpenNow,
  mapsUrl,
  regionName,
  weekdayName,
  type Branch,
} from "@nb/commerce/location";
import { storeAnchor } from "../model/stores";

/** A store with live open/closed status, today's and the week's hours, directions and "my store". */
export function StoreCard({
  store,
  now,
  mine,
  onToggleMine,
}: {
  store: Branch;
  now: Date;
  mine: boolean;
  onToggleMine: () => void;
}) {
  const { t, locale } = useI18n();
  const open = isOpenNow(store, now);
  const today = now.getDay();
  const todayHours = formatHours(store.hours[today], locale);

  return (
    <li
      id={storeAnchor(store.id)}
      className={cn(
        "flex animate-fade-up scroll-mt-32 flex-col gap-3 rounded-2xl border bg-surface p-5 shadow-card transition-[border-color,box-shadow]",
        mine ? "border-primary/60 ring-2 ring-primary/15" : "border-border"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-fg">{store.name}</h3>
          {mine && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-primary">
              <Star className="size-3.5 fill-current" aria-hidden="true" />
              {t("stores.myStore")}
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
          {store.line1}
          <br />
          {store.city}, {store.region} {store.postalCode}
          <br />
          {regionName(store.country, locale)}
        </span>
      </address>
      <p className="flex items-center gap-2 text-sm">
        <Phone className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        <a
          href={telHref(store.phone)}
          className="font-medium text-fg tabular-nums hover:text-primary hover:underline"
        >
          {store.phone}
        </a>
      </p>
      <p className="flex items-center gap-2 text-sm text-fg-muted">
        <Clock className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        {todayHours
          ? t("contact.branches.today", { hours: todayHours })
          : t("contact.branches.closedToday")}
      </p>

      <details className="group rounded-xl bg-surface-2/60 text-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 font-medium text-fg hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
          {t("contact.branches.allHours")}
          <ChevronDown
            className="size-4 text-fg-subtle transition-transform duration-200 group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 px-3 pb-3">
          {WEEK_ORDER.map((day) => {
            const hours = formatHours(store.hours[day], locale);
            const current = day === today;
            return (
              <div key={day} className="contents">
                <dt className={current ? "font-semibold text-fg" : "text-fg-muted"}>
                  {weekdayName(day, locale)}
                </dt>
                <dd
                  className={cn(
                    "text-end tabular-nums",
                    current ? "font-semibold text-fg" : "text-fg-muted"
                  )}
                >
                  {hours ?? t("contact.branches.closedDay")}
                </dd>
              </div>
            );
          })}
        </dl>
      </details>

      <div className="mt-auto grid grid-cols-2 gap-2">
        <Button
          variant={mine ? "soft" : "secondary"}
          size="sm"
          aria-pressed={mine}
          aria-label={
            mine
              ? t("stores.unsetMyStore", { store: store.name })
              : t("stores.setMyStoreNamed", { store: store.name })
          }
          icon={mine ? <Check aria-hidden="true" /> : <Star aria-hidden="true" />}
          onClick={onToggleMine}
        >
          {mine ? t("stores.myStore") : t("stores.setMyStore")}
        </Button>
        <a
          href={mapsUrl(store)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: "secondary", size: "sm" })}
        >
          {t("contact.branches.directions")}
          <ExternalLink aria-hidden="true" />
          <span className="sr-only">{t("contact.branches.newTab")}</span>
        </a>
      </div>
    </li>
  );
}
