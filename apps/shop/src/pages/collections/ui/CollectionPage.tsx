import type { ReactNode } from "react";
import { Link } from "react-router";
import { PackageOpen } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Button, EmptyState, PageContainer, PageHeader, buttonVariants } from "@nb/ui";
import type { RetailProduct, SortKey } from "@/entities/product";
import { useCatalog } from "@/entities/product";
import {
  ProductListing,
  breadcrumbNode,
  itemListNode,
  jsonLdGraph,
  useListing,
} from "@/widgets/listing";

/**
 * Layout of a merchandised collection (deals, new arrivals, best sellers): header, optional
 * content above the list, and the product listing with filters, sort and "Load more".
 */
export function CollectionPage({
  id,
  path,
  title,
  description,
  metaDescription,
  products,
  defaultSort,
  badge,
  before,
  listHeading,
  rankOf,
  empty,
}: {
  id: string;
  path: string;
  title: string;
  description: ReactNode;
  metaDescription: string;
  products: readonly RetailProduct[];
  defaultSort: SortKey;
  badge?: ReactNode;
  /** Content between the header and the list (flash sales…). */
  before?: ReactNode;
  /** Visible heading above the list (when there is content before it). */
  listHeading?: string;
  rankOf?: (productId: number) => number | undefined;
  empty: { title: string; body: string };
}) {
  const { t } = useI18n();
  const catalog = useCatalog();
  const listing = useListing(
    { products, isPending: catalog.isPending, isError: catalog.isError, refetch: catalog.refetch },
    {
      mode: "collection",
      listId: id,
      persistKey: `collection:${id}`,
      defaultSort,
      paging: "loadMore",
    }
  );
  const crumbs = [{ label: t("common.home"), to: "/" }, { label: title }];
  const origin = SITE_URL || window.location.origin;
  usePageMeta({
    title,
    description: metaDescription,
    canonicalPath: path,
    jsonLd: listing.items.length
      ? jsonLdGraph(
          itemListNode(listing.items, { origin, name: title }),
          breadcrumbNode(
            crumbs.map((crumb) => ({ name: crumb.label, path: crumb.to })),
            origin
          )
        )
      : null,
  });

  return (
    <PageContainer className="flex flex-col gap-10">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={crumbs}
        badge={badge}
        className="mb-0"
      />
      {before}
      <section aria-labelledby={listHeading ? `${id}-list` : undefined}>
        {listHeading && (
          <h2
            id={`${id}-list`}
            className="mb-5 text-xl font-semibold tracking-tight text-fg sm:text-2xl"
          >
            {listHeading}
          </h2>
        )}
        <ProductListing
          listing={listing}
          rankOf={rankOf}
          heading={listHeading ? null : undefined}
          emptyState={
            <EmptyState
              icon={<PackageOpen />}
              title={listing.filterCount ? t("catalog.empty.title") : empty.title}
              description={listing.filterCount ? t("catalog.empty.body") : empty.body}
              action={
                <>
                  {listing.filterCount > 0 && (
                    <Button onClick={listing.clearFilters}>{t("catalog.filter.clear")}</Button>
                  )}
                  <Link to="/products" className={buttonVariants({ variant: "secondary" })}>
                    {t("catalog.browseAll")}
                  </Link>
                </>
              }
            />
          }
        />
      </section>
    </PageContainer>
  );
}
