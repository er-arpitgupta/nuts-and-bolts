import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Popover, Button } from "@nb/ui";
import { commerceConfig, useCommerceCatalog } from "../config";
import { categoryPath } from "./categories";
import { useCategoryLabel } from "./hooks";

/**
 * Desktop category bar: an "All categories" mega menu and a link per category group of the
 * channel (`categoryGroups` of the commerce config), with product counts.
 */
export function CategoryNav({ end }: { end?: ReactNode }) {
  const { t, formatNumber } = useI18n();
  const categoryLabel = useCategoryLabel();
  const { products } = useCommerceCatalog();
  const groups = commerceConfig().categoryGroups;
  const counts = new Map<string, number>();
  for (const product of products)
    counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
  const groupHref = (categories: string[]) => `/products?category=${categories.join(",")}`;

  return (
    <nav aria-label={t("nav.main")} className="hidden border-t border-border lg:block">
      <div className="container-page flex h-11 items-center gap-1">
        <Popover
          align="start"
          label={t("nav.allCategories")}
          panelClassName="w-[min(64rem,calc(100vw-4rem))] p-5"
          trigger={(props, open) => (
            <Button
              {...props}
              variant={open ? "soft" : "ghost"}
              size="sm"
              className="-ms-2 font-semibold text-fg"
              icon={<LayoutGrid aria-hidden="true" />}
            >
              {t("nav.allCategories")}
            </Button>
          )}
        >
          {(close) => (
            <div className="grid grid-cols-4 gap-6">
              {groups.map((group) => (
                <div key={group.id} className="min-w-0">
                  <Link
                    to={groupHref(group.categories)}
                    onClick={close}
                    className="group mb-2 flex items-center gap-2 text-sm font-semibold text-fg hover:text-primary"
                  >
                    <span className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary-soft-fg [&_svg]:size-4">
                      <group.icon aria-hidden="true" />
                    </span>
                    {t(`catalog.group.${group.id}` as MessageKey)}
                  </Link>
                  <ul className="flex flex-col gap-0.5 ps-9">
                    {group.categories.map((slug) => (
                      <li key={slug}>
                        <Link
                          to={categoryPath(slug)}
                          onClick={close}
                          className="flex items-center justify-between gap-2 rounded py-1 text-sm text-fg-muted hover:text-fg"
                        >
                          <span className="truncate">{categoryLabel(slug)}</span>
                          {counts.get(slug) ? (
                            <span className="text-xs text-fg-subtle tabular-nums">
                              {formatNumber(counts.get(slug)!)}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <Link
                to="/products"
                onClick={close}
                className="col-span-4 mt-1 inline-flex items-center gap-1.5 border-t border-border pt-4 text-sm font-semibold text-primary hover:underline"
              >
                {t("nav.shopAll")}
                <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
              </Link>
            </div>
          )}
        </Popover>
        <ul className="scrollbar-none flex min-w-0 flex-1 scroll-fade-x items-center gap-0.5 overflow-x-auto">
          {groups.map((group) => (
            <li key={group.id}>
              <Link
                to={groupHref(group.categories)}
                className="inline-flex h-8 items-center rounded-md px-2.5 text-sm whitespace-nowrap text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
              >
                {t(`catalog.group.${group.id}` as MessageKey)}
              </Link>
            </li>
          ))}
        </ul>
        {end}
      </div>
    </nav>
  );
}
