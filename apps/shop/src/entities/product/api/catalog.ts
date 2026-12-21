import { createCatalogClient, indexById, sellsCategory } from "@nb/commerce/product";
import { normalizeRetailProduct } from "../model/normalize";

/**
 * The Shop catalogue: the DummyJSON list filtered to the categories the Shop sells (137 products
 * in 22 categories, see CHANNEL_CATEGORIES), normalised to `RetailProduct`.
 */
export const shopCatalog = createCatalogClient({
  channel: "shop",
  normalize: normalizeRetailProduct,
  include: (raw) => sellsCategory("shop", String(raw.category ?? "")),
  cacheVersion: 1,
});

export const { useCatalog, catalogQueryOptions } = shopCatalog;
export { indexById };
