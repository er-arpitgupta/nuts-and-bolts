import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { CalendarDays, Gift, Lock, MapPin, Quote, Settings2, Share2 } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import {
  Alert,
  Breadcrumbs,
  Button,
  EmptyState,
  PageContainer,
  Progress,
  SegmentedControl,
  Skeleton,
  buttonVariants,
  toast,
} from "@nb/ui";
import { track } from "@/entities/analytics";
import { useCurrentCustomer } from "@/entities/customer";
import { useCatalog } from "@/entities/product";
import {
  registryPath,
  registryProgress,
  remainingOf,
  useRegistry,
  type Registry,
} from "@/entities/registry";
import { absoluteUrl, shareLink } from "@/features/share/share";
import { EVENT_ICONS, eventDay } from "./model/events";
import { Countdown } from "./ui/RegistryCard";
import { RegistryGift } from "./ui/RegistryGift";

const FILTERS = ["all", "needed", "purchased"] as const;
const schema = { show: param.enum(FILTERS, "all") };

function RegistryNotFound() {
  const { t } = useI18n();
  usePageMeta({ title: t("registry.detail.notFound.title"), noIndex: true });
  return (
    <PageContainer className="max-w-2xl py-16">
      <EmptyState
        titleAs="h1"
        icon={<Gift />}
        title={t("registry.detail.notFound.title")}
        description={t("registry.detail.notFound.body")}
        action={
          <Link to="/registry" className={buttonVariants({})}>
            {t("registry.detail.search")}
          </Link>
        }
      />
    </PageContainer>
  );
}

function RegistryView({ registry }: { registry: Registry }) {
  const { t, formatDate } = useI18n();
  const customer = useCurrentCustomer();
  const { byId, isPending } = useCatalog();
  const [{ show }, setQuery] = useUrlState(schema);
  const [now] = useState(() => new Date());
  const Icon = EVENT_ICONS[registry.eventType];
  const progress = registryProgress(registry);
  const own = customer?.id === registry.ownerId;
  const url = absoluteUrl(registryPath(registry.id), SITE_URL || window.location.origin);
  usePageMeta({
    title: registry.title,
    description: t("registry.detail.hostedBy", { hosts: registry.hosts }),
    canonicalPath: registryPath(registry.id),
    // Registries name private people: keep them out of search engines.
    noIndex: true,
  });

  const items = useMemo(
    () =>
      registry.items.filter((item) =>
        show === "needed" ? remainingOf(item) > 0 : show === "purchased" ? item.purchased > 0 : true
      ),
    [registry.items, show]
  );

  const share = async () => {
    const result = await shareLink({
      url,
      title: registry.title,
      text: t("registry.detail.shareText", { title: registry.title }),
    });
    if (result === "copied") toast.success(t("registry.detail.linkCopied"));
    if (result === "shared" || result === "copied")
      track("share", { method: result, content_type: "registry", item_id: registry.id });
  };

  return (
    <PageContainer>
      <Breadcrumbs
        className="mb-4"
        items={[
          { label: t("common.home"), to: "/" },
          { label: t("registry.title"), to: "/registry" },
          { label: registry.title },
        ]}
      />

      {own && (
        <Alert
          tone="info"
          className="mb-6"
          action={
            <Link
              to={`/account/registry?registry=${encodeURIComponent(registry.id)}`}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              <Settings2 aria-hidden="true" />
              {t("registry.detail.manage")}
            </Link>
          }
        >
          {t("registry.detail.yours")}
        </Alert>
      )}

      <header className="relative overflow-hidden rounded-3xl border border-border bg-linear-to-br from-primary-soft via-surface to-accent-soft p-6 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl animate-fade-up">
            <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
              <Icon className="size-4" aria-hidden="true" />
              {t(`registry.event.${registry.eventType}`)}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
              {registry.title}
            </h1>
            <p className="mt-2 text-fg-muted sm:text-lg">
              {t("registry.detail.hostedBy", { hosts: registry.hosts })}
            </p>
            <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-fg-muted">
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4 text-fg-subtle" aria-hidden="true" />
                <time dateTime={registry.eventDate}>
                  {formatDate(eventDay(registry.eventDate), "long")}
                </time>
              </li>
              {registry.city && (
                <li className="flex items-center gap-2">
                  <MapPin className="size-4 text-fg-subtle" aria-hidden="true" />
                  {t("registry.detail.where", { city: registry.city })}
                </li>
              )}
              <li>
                <Countdown eventDate={registry.eventDate} now={now} />
              </li>
              {registry.privacy === "private" && (
                <li className="flex items-center gap-1.5 text-xs">
                  <Lock className="size-3.5" aria-hidden="true" />
                  {t("registry.detail.private")}
                </li>
              )}
            </ul>
          </div>
          <div className="flex w-full flex-col gap-3 rounded-2xl border border-border bg-surface/80 p-4 backdrop-blur lg:w-72">
            <p className="flex justify-between text-sm text-fg">
              <span className="font-medium">
                {t("registry.gifts", { count: registry.items.length })}
              </span>
              <span className="text-fg-muted tabular-nums">
                {t("registry.progress", { purchased: progress.purchased, wanted: progress.wanted })}
              </span>
            </p>
            <Progress
              value={progress.purchased}
              max={Math.max(progress.wanted, 1)}
              tone="success"
              label={t("registry.progressLabel", { title: registry.title })}
            />
            <Button
              variant="secondary"
              icon={<Share2 aria-hidden="true" />}
              onClick={() => void share()}
            >
              {t("registry.detail.share")}
            </Button>
          </div>
        </div>
        {registry.message && (
          <figure className="mt-6 max-w-2xl rounded-2xl bg-surface/80 p-5">
            <Quote className="size-5 text-primary" aria-hidden="true" />
            <figcaption className="sr-only">{t("registry.detail.message")}</figcaption>
            <blockquote className="mt-2 whitespace-pre-line text-fg">{registry.message}</blockquote>
          </figure>
        )}
      </header>

      <section aria-labelledby="registry-gifts" className="mt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2
            id="registry-gifts"
            className="text-xl font-semibold tracking-tight text-fg sm:text-2xl"
          >
            {t("registry.mine.giftsTitle")}
          </h2>
          {registry.items.length > 0 && (
            <SegmentedControl
              label={t("registry.detail.filter.label")}
              value={show}
              onValueChange={(value) => setQuery({ show: value }, { replace: true })}
              options={FILTERS.map((filter) => ({
                value: filter,
                label: t(`registry.detail.filter.${filter}`),
              }))}
            />
          )}
        </div>
        {!registry.items.length ? (
          <EmptyState
            icon={<Gift />}
            title={t("registry.detail.noGifts.title")}
            description={t("registry.detail.noGifts.body")}
          />
        ) : isPending && !byId.size ? (
          <ul
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            aria-hidden="true"
          >
            {registry.items.map((item) => (
              <li key={item.key}>
                <Skeleton className="h-96 rounded-2xl" />
              </li>
            ))}
          </ul>
        ) : items.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <RegistryGift
                key={item.key}
                registry={registry}
                item={item}
                product={byId.get(item.productId)}
              />
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-border-strong p-8 text-center text-sm text-fg-muted">
            {t("registry.detail.noneInFilter")}
          </p>
        )}
      </section>
    </PageContainer>
  );
}

/** A gift registry as guests see it: the occasion, the hosts' note and the gifts to buy. */
export default function RegistryDetailPage() {
  const { registryId } = useParams();
  const registry = useRegistry(registryId);
  if (!registry) return <RegistryNotFound />;
  return <RegistryView key={registry.id} registry={registry} />;
}
