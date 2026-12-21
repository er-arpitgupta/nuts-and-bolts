import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIsDesktop } from "@nb/platform/hooks/useMediaQuery";
import { useUrlState } from "@nb/platform/hooks/useUrlState";
import { clampPage, totalPagesFor } from "@nb/platform/lib/pagination";
import { usePreferences, type CatalogView } from "@nb/platform/preferences/store";
import { track } from "@/entities/analytics";
import {
  activeFilterCount,
  facetCounts,
  indexById,
  queryCatalog,
  searchProducts,
  type RetailProduct,
  type SortKey,
} from "@/entities/product";
import { usePromotions } from "@/entities/promotion";
import { withLivePrices } from "@/entities/recommendation";
import {
  filterChips,
  listingSchema,
  priceBounds,
  sortOptions,
  toListingQuery,
  visibleItems,
  type ListingMode,
  type ListingState,
  type Paging,
} from "./params";

interface ListingSource {
  /** Products of the listing before search and filters, in their default ("featured") order. */
  products: readonly RetailProduct[];
  isPending: boolean;
  isError: boolean;
  refetch: () => unknown;
}

/**
 * Everything a product listing renders: URL state (filters, sort, page, page size and view),
 * results with today's prices (flash sales count for price filters and sorting), facets,
 * pagination or "Load more", filter chips and analytics (`view_item_list`, `search`).
 */
export function useListing(
  source: ListingSource,
  {
    mode,
    listId,
    persistKey,
    pathCategory = null,
    defaultSort = "relevance",
    paging = "pages",
  }: {
    mode: ListingMode;
    /** Analytics list name, e.g. "catalog", "category:laptops", "deals". */
    listId: string;
    /** sessionStorage key that restores the listing when the shopper comes back to it. */
    persistKey: string;
    pathCategory?: string | null;
    defaultSort?: SortKey;
    paging?: Paging;
  }
) {
  const isDesktop = useIsDesktop();
  const pageSize = usePreferences((state) => state.pageSize);
  const catalogView = usePreferences((state) => state.catalogView);
  const setCatalogView = usePreferences((state) => state.setCatalogView);
  const promotions = usePromotions();
  const [now] = useState(() => Date.now());

  const schema = useMemo(
    () => listingSchema({ pageSize, view: catalogView, sort: defaultSort }),
    [pageSize, catalogView, defaultSort]
  );
  const [state, setState, reset] = useUrlState(schema, { persistKey });
  const query = useMemo(
    () => toListingQuery(state, { mode, pathCategory }),
    [state, mode, pathCategory]
  );

  const priced = useMemo(
    () => withLivePrices(source.products, promotions, now),
    [source.products, promotions, now]
  );
  const searched = useMemo(() => searchProducts(priced, query.q), [priced, query.q]);
  const results = useMemo(() => queryCatalog(priced, query), [priced, query]);
  const facets = useMemo(() => facetCounts(searched, query), [searched, query]);
  const prices = useMemo(() => priceBounds(searched, query), [searched, query]);

  const totalPages = totalPagesFor(results.length, state.perPage);
  const page = clampPage(state.page, totalPages);
  // Results carry today's prices; cards get the catalogue products (they apply flash sales).
  const items = useMemo(() => {
    const originals = indexById(source.products);
    return visibleItems(results, page, state.perPage, paging).map(
      (product) => originals.get(product.id) ?? product
    );
  }, [results, page, state.perPage, paging, source.products]);

  const chips = useMemo(() => filterChips(query, mode), [query, mode]);
  const filterCount = activeFilterCount(mode === "category" ? { ...query, categories: [] } : query);

  // Router navigations are transitions and `setSearchParams` patches the last rendered URL, so
  // changes made while one is still rendering are merged instead of overwriting each other.
  const pending = useRef<Partial<ListingState> | null>(null);
  useEffect(() => {
    pending.current = null;
  }, [state]);
  const update = useCallback(
    (patch: Partial<ListingState>, options?: { replace?: boolean }) => {
      const { page: _page, ...earlier } = pending.current ?? {};
      const next = { ...earlier, ...patch };
      pending.current = next;
      setState(next, options);
    },
    [setState]
  );

  /** Clears filters but keeps the search term, sort order, page size and view. */
  const clearFilters = useCallback(() => {
    pending.current = null;
    reset(["q", "sort", "perPage", "view"]);
  }, [reset]);

  /** Grid or list (desktop only; the choice becomes the device default). Keeps the page. */
  const setView = (view: CatalogView) => {
    setCatalogView(view);
    update({ view, page }, { replace: true });
  };

  const ready = !source.isPending && !source.isError;
  const listEvent = ready
    ? JSON.stringify({
        list: listId,
        count: results.length,
        page,
        items: items
          .slice(0, 12)
          .map((product) => product.id)
          .join(","),
      })
    : "";
  useEffect(() => {
    if (listEvent)
      track("view_item_list", JSON.parse(listEvent) as Record<string, string | number>);
  }, [listEvent]);

  const searchEvent =
    ready && mode === "search" && query.q
      ? JSON.stringify({ term: query.q, results: searched.length })
      : "";
  useEffect(() => {
    if (searchEvent) track("search", JSON.parse(searchEvent) as Record<string, string | number>);
  }, [searchEvent]);

  return {
    mode,
    pathCategory,
    source,
    state,
    query,
    searched,
    results,
    items,
    facets,
    prices,
    page,
    totalPages,
    perPage: state.perPage,
    paging,
    chips,
    filterCount,
    sortOptions: sortOptions(mode),
    /** Grid on desktop when chosen; phones always get the list. */
    layout: (isDesktop ? state.view : "list") as CatalogView,
    view: state.view,
    showViewSwitch: isDesktop,
    setView,
    update,
    clearFilters,
  };
}

export type Listing = ReturnType<typeof useListing>;
