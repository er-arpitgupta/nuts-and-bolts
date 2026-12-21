import { channelCategories, commerceConfig } from "@nb/commerce/config";
import { groupOfCategory as findGroup, type CategoryGroup } from "@nb/commerce/product";

/**
 * The storefront's category navigation. Trade sells 9 of the 24 catalogue categories (see
 * `CHANNEL_CATEGORIES` and app/commerce.ts), so screens read the configured groups instead of the
 * global `CATEGORY_GROUPS`. Call these at render time: the commerce config is set during bootstrap.
 */
export const categoryGroups = (): readonly CategoryGroup[] => commerceConfig().categoryGroups;

/** Every category slug the storefront sells, in navigation order. */
export const sellableCategories = (): string[] => channelCategories();

/** The navigation group a category belongs to (null when the storefront does not sell it). */
export const groupOfCategory = (slug: string) => findGroup(slug, categoryGroups());
