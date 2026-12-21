import { useMemo } from "react";
import { Link, useLocation, useParams } from "react-router";
import { Compass } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { EmptyState, PageContainer, PageHeader, buttonVariants } from "@nb/ui";
import { channelCategories } from "@nb/commerce/config";
import { SearchBox } from "@nb/commerce/search";
import { useCatalog } from "@/entities/product";
import { featuredOrder } from "@/entities/recommendation";
import {
  ProductListing,
  breadcrumbNode,
  itemListNode,
  jsonLdGraph,
  useListing,
  type ListingMode,
} from "@/widgets/listing";
import { useCatalogHeading } from "./model/useCatalogHeading";
import { CategoryLinks } from "./ui/CategoryLinks";
import { SearchSuggestions, ZeroResults } from "./ui/ZeroResults";

/** Product listing for `/products`, `/category/:category` and `/search?q=`. */
export default function CatalogPage() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const params = useParams();
  const pathCategory = params.category ?? null;
  const mode: ListingMode = pathCategory
    ? "category"
    : pathname.startsWith("/search")
      ? "search"
      : "browse";
  const catalog = useCatalog();
  const products = useMemo(() => featuredOrder(catalog.products), [catalog.products]);
  const listing = useListing(
    {
      products,
      isPending: catalog.isPending,
      isError: catalog.isError,
      refetch: catalog.refetch,
    },
    {
      mode,
      pathCategory,
      listId: mode === "category" ? `category:${pathCategory}` : mode,
      persistKey: `catalog:${pathname}`,
    }
  );
  const heading = useCatalogHeading(listing);
  const { query, items, page, perPage, paging } = listing;

  // Categories the Shop does not sell (e.g. trade-only groceries) are "not found" here.
  const unknownCategory =
    mode === "category" &&
    catalog.status === "success" &&
    !channelCategories().includes(pathCategory!) &&
    !catalog.products.some((product) => product.category === pathCategory);

  const origin = SITE_URL || window.location.origin;
  const crumbNodes = heading.crumbs.map((crumb) => ({ name: String(crumb.label), path: crumb.to }));
  usePageMeta({
    title: unknownCategory ? t("catalog.categoryNotFoundTitle") : heading.title,
    description:
      heading.metaDescription ?? t("catalog.metaDescription", { count: catalog.products.length }),
    canonicalPath:
      mode === "category" && pathCategory ? pathname : mode === "browse" ? "/products" : undefined,
    noIndex: mode === "search" || unknownCategory,
    jsonLd:
      unknownCategory || mode === "search" || !items.length
        ? null
        : jsonLdGraph(
            itemListNode(items, {
              origin,
              name: heading.title,
              offset: paging === "pages" ? (page - 1) * perPage : 0,
            }),
            breadcrumbNode(crumbNodes, origin)
          ),
  });

  if (unknownCategory) {
    return (
      <PageContainer>
        <PageHeader
          title={t("catalog.categoryNotFoundTitle")}
          breadcrumbs={heading.crumbs.slice(0, 2)}
        />
        <EmptyState
          icon={<Compass />}
          title={t("catalog.categoryNotFoundHint")}
          description={t("catalog.categoryNotFoundBody", { category: pathCategory ?? "" })}
          action={
            <div className="flex w-full max-w-md flex-col gap-3">
              <SearchBox />
              <Link to="/products" className={buttonVariants({ variant: "secondary" })}>
                {t("catalog.browseAll")}
              </Link>
            </div>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={heading.title}
        description={heading.description}
        breadcrumbs={heading.crumbs}
      />
      {heading.group && (mode === "category" || mode === "browse") && (
        <CategoryLinks group={heading.group} current={pathCategory} />
      )}
      {mode === "search" && !query.q ? (
        <div className="flex max-w-2xl flex-col gap-8">
          <SearchBox autoFocus />
          <SearchSuggestions products={catalog.products} />
        </div>
      ) : (
        <ProductListing
          listing={listing}
          emptyState={
            <ZeroResults
              products={catalog.products}
              query={query.q}
              filterCount={listing.filterCount}
              onClearFilters={listing.clearFilters}
            />
          }
        />
      )}
    </PageContainer>
  );
}
