import { useMemo } from "react";
import { clampPage, paginate, totalPagesFor } from "../lib/pagination";
import { param, useUrlState, type Param, type UrlState } from "./useUrlState";

export const LIST_PAGE_SIZES = [10, 25, 50, 100] as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FilterSchema = Record<string, Param<any>>;

interface BaseQuery {
  q: string;
  sort: string;
  dir: "asc" | "desc";
  page: number;
  size: number;
}

export type DataListQuery<F extends FilterSchema> = BaseQuery & UrlState<F>;

export interface DataListOptions<T, F extends FilterSchema> {
  /** sessionStorage key that makes the list "stateful" when the user comes back to it. */
  persistKey: string;
  /** Text searched by the `q` box. */
  searchText: (row: T) => string;
  /** Sortable columns: id → comparator (ascending). */
  sorters: Record<string, (a: T, b: T) => number>;
  defaultSort: { id: string; dir: "asc" | "desc" };
  /** Extra URL filters (status, role, date…). */
  filters?: F;
  filterFn?: (row: T, query: DataListQuery<F>) => boolean;
  defaultPageSize?: number;
}

/**
 * Search, filters, sorting and pagination for client-side lists (orders, quotes, invoices,
 * users…), all stored in the URL with session restore (see useUrlState).
 */
export function useDataList<T, F extends FilterSchema = Record<string, never>>(
  rows: readonly T[],
  options: DataListOptions<T, F>
) {
  const {
    persistKey,
    searchText,
    sorters,
    defaultSort,
    filters,
    filterFn,
    defaultPageSize = 10,
  } = options;

  const schema = useMemo(
    () => {
      const sortIds = Object.keys(sorters);
      return {
        q: param.string(),
        sort: param.enum(sortIds.length ? sortIds : [defaultSort.id], defaultSort.id),
        dir: param.enum(["asc", "desc"] as const, defaultSort.dir),
        page: param.number(1, { min: 1 }),
        size: param.number(defaultPageSize, { min: 5, max: 100 }),
        ...(filters ?? ({} as F)),
      };
    },
    // The schema is static for a given list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [persistKey]
  );

  const [state, setState, reset] = useUrlState(schema, { persistKey });
  const query = state as unknown as DataListQuery<F>;

  const filtered = useMemo(() => {
    const terms = query.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const sorter = sorters[query.sort];
    const result = rows.filter((row) => {
      if (terms.length) {
        const text = searchText(row).toLowerCase();
        if (!terms.every((term) => text.includes(term))) return false;
      }
      return filterFn ? filterFn(row, query) : true;
    });
    if (sorter) result.sort((a, b) => (query.dir === "asc" ? sorter(a, b) : sorter(b, a)));
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, query]);

  const totalPages = totalPagesFor(filtered.length, query.size);
  const page = clampPage(query.page, totalPages);
  const pageRows = useMemo(
    () => paginate(filtered, page, query.size),
    [filtered, page, query.size]
  );
  const activeFilters = Object.keys(filters ?? {}).filter((key) => {
    const value = (query as unknown as Record<string, unknown>)[key];
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  }).length;

  const setQuery = (patch: Partial<DataListQuery<F>>) => setState(patch as never);

  return {
    query,
    setQuery,
    reset,
    rows: pageRows,
    filtered,
    total: filtered.length,
    page,
    pageSize: query.size,
    totalPages,
    sort: { id: query.sort, dir: query.dir },
    activeFilters,
    hasActiveFilters: activeFilters > 0 || Boolean(query.q),
    /** Toggles direction when the same column is clicked again. */
    toggleSort: (id: string) =>
      setQuery({
        sort: id,
        dir: query.sort === id && query.dir === "asc" ? "desc" : "asc",
      } as Partial<DataListQuery<F>>),
    setPage: (next: number) => setQuery({ page: next } as Partial<DataListQuery<F>>),
    setPageSize: (size: number) => setQuery({ size } as Partial<DataListQuery<F>>),
  };
}
