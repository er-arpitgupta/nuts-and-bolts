import { useCallback, useEffect, useMemo, useRef } from "react";
import { useLocation, useParams } from "react-router";
import { useUrlState } from "@nb/platform/hooks/useUrlState";
import { clampPage, paginate, totalPagesFor } from "@nb/platform/lib/pagination";
import { usePreferences } from "@nb/platform/preferences/store";
import {
  activeFilterCount,
  facetCounts,
  queryCatalog,
  searchProducts,
  sellableCategories,
  useCatalog,
} from "@/entities/product";
import { useCurrentUser } from "@/entities/user";
import {
  catalogSchema,
  filterChips,
  moqCounts,
  priceBounds,
  toCatalogQuery,
  type CatalogMode,
  type CatalogUrlState,
} from "./params";

/** Everything the product listing renders: URL state, query, results, facets and pagination. */
export function useCatalogListing() {
  const { pathname } = useLocation();
  const params = useParams();
  const pathCategory = params.category ?? null;
  const mode: CatalogMode = pathCategory
    ? "category"
    : pathname.startsWith("/search")
      ? "search"
      : "browse";
  const defaultPageSize = usePreferences((state) => state.pageSize);
  const canSeePrices = Boolean(useCurrentUser());
  const catalog = useCatalog();

  const schema = useMemo(() => catalogSchema(defaultPageSize), [defaultPageSize]);
  const [state, setState, reset] = useUrlState(schema, { persistKey: `catalog:${pathname}` });

  const query = useMemo(
    () => toCatalogQuery(state, { mode, pathCategory, canSeePrices }),
    [state, mode, pathCategory, canSeePrices]
  );
  const searched = useMemo(
    () => searchProducts(catalog.products, query.q),
    [catalog.products, query.q]
  );
  const results = useMemo(() => queryCatalog(catalog.products, query), [catalog.products, query]);
  const facets = useMemo(() => facetCounts(searched, query), [searched, query]);
  const moq = useMemo(() => moqCounts(searched, query), [searched, query]);
  const prices = useMemo(() => priceBounds(searched, query), [searched, query]);

  const totalPages = totalPagesFor(results.length, state.size);
  const page = clampPage(state.page, totalPages);
  const pageItems = useMemo(() => paginate(results, page, state.size), [results, page, state.size]);

  const chips = useMemo(() => filterChips(query, mode), [query, mode]);
  const filterCount = activeFilterCount(mode === "category" ? { ...query, categories: [] } : query);

  // Categories the storefront does not sell (e.g. Shop-only fashion) are "not found" here.
  const unknownCategory =
    mode === "category" &&
    catalog.status === "success" &&
    !sellableCategories().includes(pathCategory!) &&
    !catalog.products.some((product) => product.category === pathCategory);

  // Router navigations are transitions and `setSearchParams` patches the last *rendered* URL, so
  // changes made while one is still rendering are merged here instead of overwriting each other.
  const pending = useRef<Partial<CatalogUrlState> | null>(null);
  useEffect(() => {
    pending.current = null;
  }, [state]);
  const update = useCallback(
    (patch: Partial<CatalogUrlState>) => {
      const { page: _page, ...earlier } = pending.current ?? {};
      const next = { ...earlier, ...patch };
      pending.current = next;
      setState(next);
    },
    [setState]
  );
  /** Clears filters but keeps the search term, sort order and page size. */
  const clearFilters = useCallback(() => {
    pending.current = null;
    reset(["q", "sort", "size"]);
  }, [reset]);

  return {
    mode,
    pathCategory,
    canSeePrices,
    catalog,
    state,
    query,
    results,
    facets,
    moq,
    prices,
    page,
    pageSize: state.size,
    pageItems,
    chips,
    filterCount,
    unknownCategory,
    update,
    clearFilters,
  };
}

export type CatalogListing = ReturnType<typeof useCatalogListing>;
