import { useI18n, type MessageKey } from "@nb/platform/i18n";
import type { Crumb } from "@nb/ui";
import { commerceConfig } from "@nb/commerce/config";
import { groupOfCategory, useCategoryLabel } from "@/entities/product";
import type { Listing } from "@/widgets/listing";
import { groupHref, matchingGroup } from "./catalog";

/** Title, description and breadcrumbs (with paths for structured data) of the catalogue page. */
export function useCatalogHeading({
  mode,
  pathCategory,
  query,
}: Pick<Listing, "mode" | "pathCategory" | "query">) {
  const { t } = useI18n();
  const categoryLabel = useCategoryLabel();
  const groups = commerceConfig().categoryGroups;
  const home = { label: t("common.home"), to: "/" };
  const all = { label: t("shell.allProducts"), to: "/products" };

  if (mode === "category" && pathCategory) {
    const label = categoryLabel(pathCategory);
    const group = groupOfCategory(pathCategory, groups);
    const crumbs: Crumb[] = [home, all];
    if (group && group.categories.length > 1)
      crumbs.push({ label: t(`catalog.group.${group.id}` as MessageKey), to: groupHref(group) });
    crumbs.push({ label });
    return {
      title: label,
      description: t("catalog.categoryIntro", { category: label }),
      metaDescription: t("catalog.categoryDescription", { category: label }),
      crumbs,
      group,
    };
  }

  if (mode === "search") {
    const title = query.q
      ? t("catalog.query.title", { query: query.q })
      : t("catalog.query.emptyTitle");
    return {
      title,
      description: query.q ? undefined : t("catalog.query.emptyBody"),
      metaDescription: undefined,
      crumbs: [home, { label: t("catalog.query.crumb") }] as Crumb[],
      group: null,
    };
  }

  const group = matchingGroup(query.categories, groups);
  if (group) {
    const label = t(`catalog.group.${group.id}` as MessageKey);
    return {
      title: label,
      description: t("catalog.groupDescription", { group: label }),
      metaDescription: t("catalog.groupDescription", { group: label }),
      crumbs: [home, all, { label }] as Crumb[],
      group,
    };
  }
  return {
    title: t("catalog.title"),
    description: t("catalog.description"),
    metaDescription: undefined,
    crumbs: [home, { label: t("shell.allProducts") }] as Crumb[],
    group: null,
  };
}
