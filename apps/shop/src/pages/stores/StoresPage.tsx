import { useMemo } from "react";
import { MapPinned, PackageCheck, ShoppingBag, Store } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { useMinuteClock } from "@nb/platform/hooks/useMinuteClock";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { Breadcrumbs, Button, EmptyState, PageContainer, SearchField, toast } from "@nb/ui";
import { BRANCHES, findBranch, searchBranches } from "@nb/commerce/location";
import {
  sortByPreference,
  togglePreferredStore,
  usePreferredStoreId,
} from "@/entities/store-preference";
import { storesJsonLd } from "./model/stores";
import { StoreCard } from "./ui/StoreCard";

const schema = { q: param.string() };

function CollectSteps() {
  const { t } = useI18n();
  const steps = [
    {
      icon: ShoppingBag,
      title: t("stores.collect.step1.title"),
      body: t("stores.collect.step1.body"),
    },
    {
      icon: PackageCheck,
      title: t("stores.collect.step2.title"),
      body: t("stores.collect.step2.body"),
    },
    { icon: Store, title: t("stores.collect.step3.title"), body: t("stores.collect.step3.body") },
  ];
  return (
    <section
      aria-labelledby="collect-title"
      className="mt-10 rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8"
    >
      <h2 id="collect-title" className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
        {t("stores.collect.title")}
      </h2>
      <p className="mt-1 text-sm text-fg-muted">{t("stores.collect.description")}</p>
      <ol className="mt-6 grid gap-6 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4">
            <span
              className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-soft-fg"
              aria-hidden="true"
            >
              <step.icon className="size-6" />
              <span className="absolute -end-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-[0.6875rem] font-bold text-primary-fg">
                {index + 1}
              </span>
            </span>
            <div>
              <h3 className="font-semibold text-fg">{step.title}</h3>
              <p className="mt-1 text-sm text-fg-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Store locator: search, live opening hours, directions, "my store" and click & collect. */
export default function StoresPage() {
  const { t } = useI18n();
  const [{ q }, setQuery] = useUrlState(schema);
  const now = new Date(useMinuteClock());
  const preferredId = usePreferredStoreId();
  const stores = useMemo(() => sortByPreference(searchBranches(q), preferredId), [q, preferredId]);
  const brand = t("brand.name");
  const jsonLd = useMemo(
    () => storesJsonLd(BRANCHES, { origin: SITE_URL || window.location.origin, brand }),
    [brand]
  );
  usePageMeta({
    title: t("stores.title"),
    description: t("stores.metaDescription"),
    canonicalPath: "/stores",
    jsonLd,
  });

  const toggle = (id: string) => {
    const name = findBranch(id)?.name ?? id;
    const chosen = togglePreferredStore(id);
    if (chosen)
      toast.success(t("stores.saved", { store: name }), { description: t("stores.savedBody") });
    else toast.info(t("stores.removed", { store: name }));
  };

  return (
    <PageContainer>
      <Breadcrumbs
        className="mb-4"
        items={[{ label: t("common.home"), to: "/" }, { label: t("stores.title") }]}
      />
      <section className="relative overflow-hidden rounded-3xl border border-border bg-linear-to-br from-primary-soft via-surface to-accent-soft px-5 py-10 sm:px-10 sm:py-12">
        <div
          className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full bg-primary/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-2xl animate-fade-up">
          <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
            <MapPinned className="size-4" aria-hidden="true" />
            {t("stores.hero.eyebrow")}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {t("stores.hero.title")}
          </h1>
          <p className="mt-3 text-fg-muted sm:text-lg">{t("stores.hero.body")}</p>
          <SearchField
            value={q}
            onChange={(value) => setQuery({ q: value }, { replace: true })}
            label={t("stores.search.label")}
            placeholder={t("stores.search.placeholder")}
            className="mt-6 sm:max-w-md"
          />
        </div>
      </section>

      <section aria-labelledby="stores-title" className="mt-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2
            id="stores-title"
            className="text-xl font-semibold tracking-tight text-fg sm:text-2xl"
          >
            {t("stores.listTitle")}
          </h2>
          <p className="text-sm text-fg-muted" aria-live="polite">
            {t("stores.results", { count: stores.length, query: q })}
          </p>
        </div>
        {stores.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stores.map((store) => (
              <StoreCard
                key={store.id}
                store={store}
                now={now}
                mine={store.id === preferredId}
                onToggleMine={() => toggle(store.id)}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<MapPinned />}
            title={t("stores.noResults.title")}
            description={t("stores.noResults.body")}
            action={
              <Button variant="secondary" onClick={() => setQuery({ q: "" })}>
                {t("stores.noResults.clear")}
              </Button>
            }
          />
        )}
      </section>

      <CollectSteps />
    </PageContainer>
  );
}
