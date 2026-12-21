import { LayoutGrid, List, SlidersHorizontal } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import type { CatalogView } from "@nb/platform/preferences/store";
import { Button, Field, SegmentedControl, Select } from "@nb/ui";
import type { SortKey } from "@/entities/product";
import { sortOptions } from "../model/params";
import type { CatalogListing } from "../model/useCatalogListing";

/** Result count, sort order and (desktop) grid/list switch; on small screens also "Filters (n)". */
export function CatalogToolbar({
  listing,
  showFiltersButton,
  onOpenFilters,
  showViewSwitch,
  view,
  onViewChange,
}: {
  listing: CatalogListing;
  showFiltersButton: boolean;
  onOpenFilters: () => void;
  showViewSwitch: boolean;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
}) {
  const { t } = useI18n();
  const { query, results, catalog, mode, canSeePrices, filterCount, update } = listing;
  const sortLabel = (key: SortKey) =>
    key === "relevance" && mode !== "search"
      ? t("catalog.sort.featured")
      : t(`catalog.sort.${key}`);

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {showFiltersButton && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenFilters}
            icon={<SlidersHorizontal aria-hidden="true" />}
          >
            {t("catalog.filter.button", { count: filterCount })}
          </Button>
        )}
        <p className="text-sm text-fg-muted tabular-nums" aria-live="polite" aria-atomic="true">
          {catalog.isPending
            ? t("common.loading")
            : t("catalog.resultCount", { count: results.length })}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Field
          label={t("common.sortBy")}
          className="flex-row items-center gap-2 [&_label]:sr-only [&_label]:whitespace-nowrap [&_label]:text-fg-muted sm:[&_label]:not-sr-only"
        >
          <Select
            selectSize="sm"
            value={query.sort}
            onValueChange={(sort) => update({ sort })}
            className="min-w-40"
            options={sortOptions(canSeePrices).map((key) => ({
              value: key,
              label: sortLabel(key),
            }))}
          />
        </Field>
        {showViewSwitch && (
          <SegmentedControl<CatalogView>
            label={t("catalog.viewMode")}
            size="sm"
            value={view}
            onValueChange={onViewChange}
            options={[
              {
                value: "grid",
                label: null,
                icon: <LayoutGrid aria-hidden="true" />,
                title: t("catalog.gridView"),
              },
              {
                value: "list",
                label: null,
                icon: <List aria-hidden="true" />,
                title: t("catalog.listView"),
              },
            ]}
          />
        )}
      </div>
    </div>
  );
}
