import { useRef, useState } from "react";
import { Link } from "react-router";
import { Compass, SearchX } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useIsDesktop, useIsLargeScreen } from "@nb/platform/hooks/useMediaQuery";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { PAGE_SIZE_OPTIONS } from "@nb/platform/lib/pagination";
import { usePreferences } from "@nb/platform/preferences/store";
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  PageContainer,
  PageHeader,
  Pagination,
  buttonVariants,
} from "@nb/ui";
import { SearchBox } from "@nb/commerce/search";
import { useCatalogHeading } from "./model/useCatalogHeading";
import { useCatalogListing, type CatalogListing } from "./model/useCatalogListing";
import { ActiveFilters } from "./ui/ActiveFilters";
import { CatalogResults, CatalogResultsSkeleton, FiltersSkeleton } from "./ui/CatalogResults";
import { CatalogToolbar } from "./ui/CatalogToolbar";
import { FiltersPanel } from "./ui/FiltersPanel";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Product listing for `/products`, `/category/:category` and `/search?q=`. */
export default function CatalogPage() {
  const { t } = useI18n();
  const listing = useCatalogListing();
  const heading = useCatalogHeading(listing);
  const { mode, query, catalog, unknownCategory } = listing;

  usePageMeta({
    title: unknownCategory ? t("catalog.categoryNotFoundTitle") : heading.title,
    description:
      mode === "category"
        ? heading.description
        : t("catalog.metaDescription", { count: catalog.products.length }),
    noIndex: mode === "search" || unknownCategory,
  });

  if (unknownCategory) {
    return (
      <PageContainer>
        <PageHeader
          title={t("catalog.categoryNotFoundTitle")}
          breadcrumbs={heading.crumbs.slice(0, 2)}
        />
        <EmptyState
          icon={<Compass />}
          title={t("catalog.categoryNotFoundHint")}
          description={t("catalog.categoryNotFoundBody", { category: listing.pathCategory ?? "" })}
          action={
            <div className="flex w-full max-w-md flex-col gap-3">
              <SearchBox />
              <Link to="/products" className={buttonVariants({ variant: "secondary" })}>
                {t("catalog.browseAll")}
              </Link>
            </div>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={heading.title}
        description={heading.description}
        breadcrumbs={heading.crumbs}
      />
      {mode === "search" && !query.q ? (
        <div className="max-w-xl">
          <SearchBox autoFocus />
        </div>
      ) : (
        <CatalogBody listing={listing} />
      )}
    </PageContainer>
  );
}

function CatalogBody({ listing }: { listing: CatalogListing }) {
  const { t } = useI18n();
  const isDesktop = useIsDesktop();
  const isLargeScreen = useIsLargeScreen();
  const view = usePreferences((state) => state.catalogView);
  const setView = usePreferences((state) => state.setCatalogView);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const {
    catalog,
    results,
    pageItems,
    page,
    pageSize,
    update,
    filterCount,
    clearFilters,
    mode,
    query,
  } = listing;
  const layout = isDesktop ? view : "list";

  const goToPage = (next: number) => {
    update({ page: next });
    const target = resultsRef.current;
    if (!target) return;
    target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  };

  let content;
  if (catalog.isError)
    content = <ErrorState title={t("catalog.loadError")} onRetry={() => void catalog.refetch()} />;
  else if (catalog.isPending) content = <CatalogResultsSkeleton layout={layout} />;
  else if (!results.length)
    content = (
      <EmptyState
        icon={<SearchX />}
        title={
          mode === "search"
            ? t("catalog.noResultsSearch", { query: query.q })
            : t("catalog.noResultsTitle")
        }
        description={
          mode === "search" && !filterCount
            ? t("catalog.searchSuggestion")
            : t("catalog.noResultsBody")
        }
        action={
          <>
            {filterCount > 0 && <Button onClick={clearFilters}>{t("catalog.clearFilters")}</Button>}
            <Link to="/products" className={buttonVariants({ variant: "secondary" })}>
              {t("catalog.browseAll")}
            </Link>
          </>
        }
      />
    );
  else content = <CatalogResults products={pageItems} layout={layout} />;

  const filters = catalog.isPending ? <FiltersSkeleton /> : <FiltersPanel listing={listing} />;

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 xl:gap-10">
      {isLargeScreen && (
        <aside
          aria-labelledby="catalog-filters-title"
          className="sticky top-40 scrollbar-none max-h-[calc(100dvh-11rem)] self-start overflow-y-auto overscroll-contain pe-1 pb-6"
        >
          <div className="mb-4 flex min-h-8 items-center justify-between gap-2">
            <h2 id="catalog-filters-title" className="text-base font-semibold text-fg">
              {t("catalog.filter.title")}
            </h2>
            {filterCount > 0 && (
              <Button variant="link" size="sm" onClick={clearFilters}>
                {t("common.clearAll")}
              </Button>
            )}
          </div>
          {filters}
        </aside>
      )}

      <div className="min-w-0">
        <CatalogToolbar
          listing={listing}
          showFiltersButton={!isLargeScreen}
          onOpenFilters={() => setFiltersOpen(true)}
          showViewSwitch={isDesktop}
          view={view}
          onViewChange={setView}
        />
        <ActiveFilters listing={listing} />
        <div
          ref={resultsRef}
          tabIndex={-1}
          className="scroll-mt-24 focus:outline-none lg:scroll-mt-44"
        >
          <h2 className="sr-only">{t("catalog.resultsHeading")}</h2>
          {content}
        </div>
        {!catalog.isPending && !catalog.isError && (
          <Pagination
            className="mt-8 border-t border-border pt-5"
            page={page}
            pageSize={pageSize}
            total={results.length}
            onPageChange={goToPage}
            onPageSizeChange={(size) => update({ size })}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
          />
        )}
      </div>

      {!isLargeScreen && (
        <Dialog
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          variant="sheet"
          title={t("catalog.filter.title")}
          description={filterCount ? t("catalog.filter.active", { count: filterCount }) : undefined}
          footer={
            <>
              {filterCount > 0 && (
                <Button variant="ghost" onClick={clearFilters}>
                  {t("common.clearAll")}
                </Button>
              )}
              <Button className="flex-1 sm:flex-none" onClick={() => setFiltersOpen(false)}>
                {t("catalog.filter.apply", { count: results.length })}
              </Button>
            </>
          }
        >
          {filters}
        </Dialog>
      )}
    </div>
  );
}
