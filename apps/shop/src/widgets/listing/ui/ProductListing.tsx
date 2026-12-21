import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { SearchX } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useIsLargeScreen } from "@nb/platform/hooks/useMediaQuery";
import { PAGE_SIZE_OPTIONS } from "@nb/platform/lib/pagination";
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Pagination,
  Progress,
  buttonVariants,
} from "@nb/ui";
import type { Listing } from "../model/useListing";
import { ActiveFilters } from "./ActiveFilters";
import { FiltersPanel } from "./FiltersPanel";
import { ListingToolbar } from "./ListingToolbar";
import { FiltersSkeleton, ProductResults, ProductResultsSkeleton } from "./ProductResults";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * A product listing: facets in a sticky sidebar (large screens) or a bottom sheet, toolbar with
 * the announced result count, sort and grid/list switch, active filter chips, results with
 * skeletons and an empty state, and numbered pages or "Load more" (both kept in the URL).
 */
export function ProductListing({
  listing,
  emptyState,
  rankOf,
  heading,
}: {
  listing: Listing;
  /** Shown when nothing matches (defaults to "No products match"). */
  emptyState?: ReactNode;
  rankOf?: (productId: number) => number | undefined;
  /** Visually hidden heading of the results ("Products"); null when the page shows its own. */
  heading?: string | null;
}) {
  const { t } = useI18n();
  const isLargeScreen = useIsLargeScreen();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const focusFrom = useRef<number | null>(null);
  const { source, results, items, page, perPage, paging, update, filterCount, clearFilters } =
    listing;
  const layout = listing.layout;

  // After "Load more", focus moves to the first product that was added.
  useEffect(() => {
    if (focusFrom.current === null || items.length <= focusFrom.current) return;
    const item = listRef.current?.children[focusFrom.current];
    focusFrom.current = null;
    item?.querySelector<HTMLElement>("h3 a")?.focus();
  }, [items.length]);

  const goToPage = (next: number) => {
    update({ page: next });
    const target = resultsRef.current;
    if (!target) return;
    target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  };

  const loadMore = () => {
    focusFrom.current = items.length;
    update({ page: page + 1 }, { replace: true });
  };

  let content: ReactNode;
  if (source.isError)
    content = <ErrorState title={t("catalog.loadError")} onRetry={() => void source.refetch()} />;
  else if (source.isPending) content = <ProductResultsSkeleton layout={layout} />;
  else if (!results.length)
    content = emptyState ?? (
      <EmptyState
        icon={<SearchX />}
        title={t("catalog.empty.title")}
        description={t("catalog.empty.body")}
        action={
          <>
            {filterCount > 0 && <Button onClick={clearFilters}>{t("catalog.filter.clear")}</Button>}
            <Link to="/products" className={buttonVariants({ variant: "secondary" })}>
              {t("catalog.browseAll")}
            </Link>
          </>
        }
      />
    );
  else
    content = <ProductResults products={items} layout={layout} rankOf={rankOf} listRef={listRef} />;

  const filters = source.isPending ? <FiltersSkeleton /> : <FiltersPanel listing={listing} />;
  const ready = !source.isPending && !source.isError && results.length > 0;

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 xl:gap-10">
      {isLargeScreen && (
        <aside
          aria-labelledby="listing-filters-title"
          className="sticky top-40 scrollbar-none max-h-[calc(100dvh-11rem)] self-start overflow-y-auto overscroll-contain pe-1 pb-6"
        >
          <div className="mb-4 flex min-h-8 items-center justify-between gap-2">
            <h2 id="listing-filters-title" className="text-base font-semibold text-fg">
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
        <ListingToolbar
          listing={listing}
          showFiltersButton={!isLargeScreen}
          onOpenFilters={() => setFiltersOpen(true)}
        />
        <ActiveFilters listing={listing} />
        <div
          ref={resultsRef}
          tabIndex={-1}
          className="scroll-mt-24 focus:outline-none lg:scroll-mt-44"
        >
          {heading !== null && (
            <h2 className="sr-only">{heading ?? t("catalog.resultsHeading")}</h2>
          )}
          {content}
        </div>
        {ready &&
          (paging === "pages" ? (
            <Pagination
              className="mt-8 border-t border-border pt-5"
              page={page}
              pageSize={perPage}
              total={results.length}
              onPageChange={goToPage}
              onPageSizeChange={(size) => update({ perPage: size })}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
            />
          ) : (
            <div className="mt-8 flex flex-col items-center gap-3 border-t border-border pt-6">
              <p className="text-sm text-fg-muted tabular-nums" aria-live="polite">
                {t("catalog.loadMore.progress", { shown: items.length, total: results.length })}
              </p>
              <Progress
                value={items.length}
                max={results.length}
                label={t("catalog.loadMore.progress", {
                  shown: items.length,
                  total: results.length,
                })}
                className="max-w-xs"
              />
              {items.length < results.length && (
                <Button variant="secondary" onClick={loadMore}>
                  {t("pagination.loadMore")}
                </Button>
              )}
            </div>
          ))}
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
