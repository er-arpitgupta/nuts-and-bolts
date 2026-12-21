import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Gift, Search } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import {
  Breadcrumbs,
  Button,
  EmptyState,
  PageContainer,
  SearchField,
  Select,
  buttonVariants,
} from "@nb/ui";
import { REGISTRY_EVENTS, searchRegistries, useRegistries } from "@/entities/registry";
import { RegistryCard } from "./ui/RegistryCard";

const schema = {
  q: param.string(),
  type: param.enum(["", ...REGISTRY_EVENTS], ""),
};

/** Find a public gift registry by the hosts' names, the occasion or the city. */
export default function RegistryPage() {
  const { t } = useI18n();
  const registries = useRegistries();
  const [{ q, type }, setQuery, reset] = useUrlState(schema, { persistKey: "registry-search" });
  const [now] = useState(() => new Date());
  const results = useMemo(
    () =>
      searchRegistries(registries, q, {
        eventType: type,
        eventLabel: (event) => t(`registry.event.${event}`),
        now,
      }),
    [registries, q, type, t, now]
  );
  usePageMeta({
    title: t("registry.title"),
    description: t("registry.metaDescription"),
    canonicalPath: "/registry",
  });

  return (
    <PageContainer>
      <Breadcrumbs
        className="mb-4"
        items={[{ label: t("common.home"), to: "/" }, { label: t("registry.title") }]}
      />
      <section className="relative overflow-hidden rounded-3xl border border-border bg-linear-to-br from-accent-soft via-surface to-primary-soft px-5 py-10 sm:px-10 sm:py-12">
        <div className="relative max-w-2xl animate-fade-up">
          <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
            <Gift className="size-4" aria-hidden="true" />
            {t("registry.hero.eyebrow")}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {t("registry.hero.title")}
          </h1>
          <p className="mt-3 text-fg-muted sm:text-lg">{t("registry.hero.body")}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <SearchField
              value={q}
              onChange={(value) => setQuery({ q: value }, { replace: true })}
              label={t("registry.search.label")}
              placeholder={t("registry.search.placeholder")}
              className="sm:max-w-sm"
            />
            <Select
              aria-label={t("registry.filter.event")}
              value={type}
              onValueChange={(value) => setQuery({ type: value })}
              className="sm:w-52"
              options={[
                { value: "", label: t("registry.filter.all") },
                ...REGISTRY_EVENTS.map((event) => ({
                  value: event,
                  label: t(`registry.event.${event}`),
                })),
              ]}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="registry-results" className="mt-10">
        <h2 id="registry-results" className="sr-only">
          {t("registry.search.label")}
        </h2>
        <p className="mb-4 text-sm text-fg-muted" aria-live="polite">
          {t("registry.results", { count: results.length })}
        </p>
        {results.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((registry) => (
              <li key={registry.id}>
                <RegistryCard registry={registry} now={now} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<Search />}
            title={t("registry.empty.title")}
            description={t("registry.empty.body")}
            action={
              (q || type) && (
                <Button variant="secondary" onClick={() => reset()}>
                  {t("registry.empty.clear")}
                </Button>
              )
            }
          />
        )}
      </section>

      <section
        aria-labelledby="registry-create"
        className="mt-12 flex flex-col items-start gap-4 rounded-3xl border border-border bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-8"
      >
        <div>
          <h2 id="registry-create" className="text-xl font-semibold tracking-tight text-fg">
            {t("registry.create.title")}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-fg-muted">{t("registry.create.body")}</p>
        </div>
        <Link to="/account/registry" className={buttonVariants({ size: "lg" })}>
          <Gift aria-hidden="true" />
          {t("registry.create.cta")}
        </Link>
      </section>
    </PageContainer>
  );
}
