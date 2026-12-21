import type { CatalogClient } from "./product/catalog";
import type { CategoryGroup } from "./product/categories";
import type { BaseProduct } from "./product/types";

/** What shared components need to know about the shopper. */
export interface CommerceSession {
  /** Signed-in user or customer id, or null for guests. */
  userId: string | null;
  /** Prices are visible (Trade hides them from guests; Shop always shows them). */
  canSeePrices: boolean;
}

/**
 * The app-specific pieces shared components use. Each app calls `configureCommerce` once at
 * start-up (and in its test setup), before anything renders.
 */
export interface CommerceConfig {
  /** The channel's catalogue (see `createCatalogClient`). */
  catalog: Pick<CatalogClient<BaseProduct>, "useCatalog" | "useProduct" | "channel">;
  /** The channel's search (see `createCatalogEngine().searchProducts`). */
  search(products: readonly BaseProduct[], query: string): BaseProduct[];
  /** Category navigation of the channel (see `groupsFor`). */
  categoryGroups: readonly CategoryGroup[];
  /** Hook returning the current shopper. */
  useSession(): CommerceSession;
}

let config: CommerceConfig | null = null;

export function configureCommerce(next: CommerceConfig): void {
  config = next;
}

export function commerceConfig(): CommerceConfig {
  if (!config) throw new Error("configureCommerce() must be called before rendering");
  return config;
}

/** The channel's catalogue state (products, loading, errors). */
export const useCommerceCatalog = () => commerceConfig().catalog.useCatalog();

/** The current shopper (see `CommerceSession`). */
export const useCommerceSession = () => commerceConfig().useSession();

/** Every category slug the channel sells, in navigation order. */
export const channelCategories = () =>
  commerceConfig().categoryGroups.flatMap((group) => group.categories);
