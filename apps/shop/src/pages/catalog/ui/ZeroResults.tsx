import { useMemo } from "react";
import { Link } from "react-router";
import { ArrowRight, SearchX } from "lucide-react";
import { Trans, useI18n, type MessageKey } from "@nb/platform/i18n";
import { Button, EmptyState, buttonVariants } from "@nb/ui";
import { commerceConfig } from "@nb/commerce/config";
import { categoryPath, useCategoryLabel, type RetailProduct } from "@/entities/product";
import { didYouMean, popularSearches } from "@/entities/recommendation";
import { groupHref } from "../model/catalog";

const chip =
  "inline-flex h-9 items-center rounded-full border border-border bg-surface px-3.5 text-sm font-medium text-fg transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary-soft-fg";

/** Popular searches and the category groups, as links (zero results and the empty search page). */
export function SearchSuggestions({ products }: { products: readonly RetailProduct[] }) {
  const { t } = useI18n();
  const terms = useMemo(() => popularSearches(products), [products]);
  const groups = commerceConfig().categoryGroups;
  return (
    <div className="flex w-full flex-col gap-6 text-start">
      {terms.length > 0 && (
        <section aria-labelledby="zero-popular">
          <h3 id="zero-popular" className="mb-2.5 text-sm font-semibold text-fg">
            {t("catalog.zero.popular")}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {terms.map((term) => (
              <li key={term}>
                <Link to={`/search?q=${encodeURIComponent(term)}`} className={chip}>
                  {term}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="zero-categories">
        <h3 id="zero-categories" className="mb-2.5 text-sm font-semibold text-fg">
          {t("catalog.zero.categories")}
        </h3>
        <ul className="flex flex-wrap gap-2">
          {groups.map((group) => (
            <li key={group.id}>
              <Link to={groupHref(group)} className={chip}>
                <group.icon className="me-1.5 size-4 text-primary" aria-hidden="true" />
                {t(`catalog.group.${group.id}` as MessageKey)}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/**
 * Nothing found: a spelling suggestion ("Did you mean…"), clearing the filters, popular searches
 * and categories.
 */
export function ZeroResults({
  products,
  query,
  filterCount,
  onClearFilters,
  category,
}: {
  products: readonly RetailProduct[];
  query: string;
  filterCount: number;
  onClearFilters: () => void;
  category?: string | null;
}) {
  const { t } = useI18n();
  const categoryLabel = useCategoryLabel();
  const suggestion = useMemo(
    () => (query && !filterCount ? didYouMean(products, query) : null),
    [products, query, filterCount]
  );
  const searching = Boolean(query) && !filterCount;

  return (
    <EmptyState
      icon={<SearchX />}
      title={searching ? t("catalog.zero.title", { query }) : t("catalog.zero.filteredTitle")}
      description={
        <span className="flex flex-col gap-2">
          {suggestion && (
            <span className="text-base text-fg">
              <Trans
                k="catalog.zero.didYouMean"
                values={{ suggestion }}
                tags={{
                  link: (children) => (
                    <Link
                      to={`/search?q=${encodeURIComponent(suggestion)}`}
                      className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      {children}
                    </Link>
                  ),
                }}
              />
            </span>
          )}
          <span>{searching ? t("catalog.zero.body") : t("catalog.zero.filteredBody")}</span>
        </span>
      }
      action={
        <div className="flex w-full max-w-2xl flex-col items-center gap-6">
          <div className="flex flex-wrap justify-center gap-2">
            {filterCount > 0 && (
              <Button onClick={onClearFilters}>{t("catalog.filter.clear")}</Button>
            )}
            {category ? (
              <Link
                to={categoryPath(category)}
                className={buttonVariants({ variant: "secondary" })}
              >
                {categoryLabel(category)}
                <ArrowRight className="flip-rtl" aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/products" className={buttonVariants({ variant: "secondary" })}>
                {t("catalog.browseAll")}
              </Link>
            )}
          </div>
          {searching && <SearchSuggestions products={products} />}
        </div>
      }
    />
  );
}
