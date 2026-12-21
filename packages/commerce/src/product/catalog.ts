import { queryOptions, useQuery } from "@tanstack/react-query";
import { CATALOG_API_URL, STORAGE_PREFIX } from "@nb/platform/config/env";
import { fetchJson } from "@nb/platform/api/query-client";
import { readJson, safeStorage } from "@nb/platform/lib/persisted-store";
import type { BaseProduct, RawProduct } from "./types";

const FIELDS = [
  "title",
  "description",
  "category",
  "price",
  "discountPercentage",
  "rating",
  "stock",
  "tags",
  "brand",
  "sku",
  "weight",
  "dimensions",
  "warrantyInformation",
  "shippingInformation",
  "reviews",
  "returnPolicy",
  "minimumOrderQuantity",
  "meta",
  "images",
  "thumbnail",
].join(",");

const EMPTY: never[] = [];
const indexCache = new WeakMap<readonly BaseProduct[], Map<number, BaseProduct>>();

export function indexById<P extends BaseProduct>(products: readonly P[]): Map<number, P> {
  let index = indexCache.get(products);
  if (!index) {
    index = new Map(products.map((product) => [product.id, product]));
    indexCache.set(products, index);
  }
  return index as Map<number, P>;
}

export interface CatalogState<P extends BaseProduct> {
  products: P[];
  byId: Map<number, P>;
  status: "pending" | "error" | "success";
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<unknown>;
}

/**
 * A channel's catalogue: the whole DummyJSON list in one request, filtered to the channel's
 * products (`include`) and normalised to its product type. The last successful list is kept in
 * localStorage, so repeat visits render instantly and the catalogue can be browsed offline;
 * TanStack Query refreshes it in the background when stale. Bump `cacheVersion` whenever the
 * normalised shape changes.
 */
export function createCatalogClient<P extends BaseProduct>({
  channel,
  normalize,
  include = () => true,
  apiUrl = CATALOG_API_URL,
  cacheVersion = 1,
}: {
  channel: string;
  normalize: (raw: RawProduct) => P;
  include?: (raw: RawProduct) => boolean;
  apiUrl?: string;
  cacheVersion?: number;
}) {
  const cacheKey = `${STORAGE_PREFIX}catalog-cache`;

  function readCache(): { savedAt: number; products: P[] } | null {
    const cached = readJson<{ version: number; savedAt: number; products: P[] }>(cacheKey);
    return cached?.version === cacheVersion && Array.isArray(cached.products) ? cached : null;
  }

  async function fetchCatalog(signal?: AbortSignal): Promise<P[]> {
    const separator = apiUrl.includes("?") ? "&" : "?";
    const data = await fetchJson<{ products?: RawProduct[] } | RawProduct[]>(
      `${apiUrl}${separator}limit=0&select=${FIELDS}`,
      { signal }
    );
    const raw = Array.isArray(data) ? data : data.products;
    if (!Array.isArray(raw)) throw new Error("Unexpected catalogue response");
    const products = raw.filter(include).map(normalize);
    safeStorage.setItem(
      cacheKey,
      JSON.stringify({ version: cacheVersion, savedAt: Date.now(), products })
    );
    return products;
  }

  const catalogQueryOptions = queryOptions({
    queryKey: ["catalog", channel],
    // No abort signal: the catalogue is shared by the whole app, so it should finish loading even
    // if the component that started it unmounts (otherwise StrictMode's double mount cancels it).
    queryFn: () => fetchCatalog(),
    initialData: () => readCache()?.products,
    initialDataUpdatedAt: () => readCache()?.savedAt,
  });

  /** Catalogue state shared by every component (one request, cached by TanStack Query). */
  function useCatalog(): CatalogState<P> {
    const query = useQuery(catalogQueryOptions);
    const products = query.data ?? (EMPTY as P[]);
    return {
      products,
      byId: indexById(products),
      status: query.status,
      isPending: query.isPending,
      isError: query.isError,
      error: query.error,
      refetch: query.refetch,
    };
  }

  function useProduct(id: number | string | undefined) {
    const catalog = useCatalog();
    const product = id === undefined ? null : (catalog.byId.get(Number(id)) ?? null);
    return { ...catalog, product };
  }

  return { channel, fetchCatalog, catalogQueryOptions, useCatalog, useProduct };
}

export type CatalogClient<P extends BaseProduct> = ReturnType<typeof createCatalogClient<P>>;
