import { useI18n, type MessageKey } from "@nb/platform/i18n";
import type { Crumb } from "@nb/ui";
import { groupOfCategory, useCategoryLabel } from "@/entities/product";
import { matchingGroup } from "./params";
import type { CatalogListing } from "./useCatalogListing";

const groupHref = (categories: string[]) => `/products?category=${categories.join(",")}`;

/** Title, description and breadcrumbs for the listing mode (all products, a category or a search). */
export function useCatalogHeading({
  mode,
  pathCategory,
  query,
}: Pick<CatalogListing, "mode" | "pathCategory" | "query">) {
  const { t } = useI18n();
  const categoryLabel = useCategoryLabel();
  const home: Crumb = { label: t("common.home"), to: "/" };
  const products: Crumb = { label: t("nav.products"), to: "/products" };

  if (mode === "category" && pathCategory) {
    const label = categoryLabel(pathCategory);
    const group = groupOfCategory(pathCategory);
    const crumbs: Crumb[] = [home, products];
    if (group && group.categories.length > 1)
      crumbs.push({
        label: t(`catalog.group.${group.id}` as MessageKey),
        to: groupHref(group.categories),
      });
    crumbs.push({ label });
    return {
      title: label,
      description: t("catalog.categoryDescription", { category: label }),
      crumbs,
    };
  }

  if (mode === "search") {
    const title = query.q
      ? t("catalog.searchTitle", { query: query.q })
      : t("catalog.searchEmptyTitle");
    return {
      title,
      description: query.q ? undefined : t("catalog.searchEmptyBody"),
      crumbs: [home, products, { label: t("catalog.searchCrumb") }],
    };
  }

  const group = matchingGroup(query.categories);
  if (group) {
    const label = t(`catalog.group.${group.id}` as MessageKey);
    return {
      title: label,
      description: t("catalog.groupDescription", { group: label }),
      crumbs: [home, products, { label }],
    };
  }
  return {
    title: t("catalog.title"),
    description: t("catalog.description"),
    crumbs: [home, { label: t("nav.products") }],
  };
}
