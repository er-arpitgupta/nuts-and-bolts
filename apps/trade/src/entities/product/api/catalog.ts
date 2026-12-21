import { createCatalogClient, indexById, sellsCategory } from "@nb/commerce/product";
import { normalizeProduct } from "../model/normalize";

/**
 * The trade catalogue: one request for the whole list, filtered to the categories Trade sells
 * (122 products in 9 categories) and cached for offline browsing.
 */
export const tradeCatalog = createCatalogClient({
  channel: "trade",
  normalize: normalizeProduct,
  include: (raw) => sellsCategory("trade", raw.category ?? ""),
  // 2: trade channel only, without ratings, reviews and MSRP.
  cacheVersion: 2,
});

export const { useCatalog, fetchCatalog, catalogQueryOptions } = tradeCatalog;
export { indexById };
