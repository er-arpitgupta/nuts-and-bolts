import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { SearchX } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Breadcrumbs,
  EmptyState,
  ErrorState,
  PageContainer,
  PageHeader,
  buttonVariants,
} from "@nb/ui";
import {
  categoryPath,
  findProduct,
  productPath,
  relatedProducts,
  useCatalog,
  useCategoryLabel,
  useProductActivity,
  type Product,
} from "@/entities/product";
import { SearchBox } from "@nb/commerce/search";
import { ProductRail } from "@/widgets/product-rail/ProductRail";
import { productIndexing, productJsonLd } from "./model/product";
import { ProductDetailsTabs, type ProductTab } from "./ui/ProductDetailsTabs";
import { ProductGallery } from "./ui/ProductGallery";
import { ProductInfo } from "./ui/ProductInfo";
import { ProductSkeleton } from "./ui/ProductSkeleton";

/** Product detail page: `/product/:productId/:slug?` (the slug is corrected to the canonical one). */
export default function ProductPage() {
  const { t } = useI18n();
  const { productId, slug } = useParams();
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const catalog = useCatalog();
  const categoryLabel = useCategoryLabel();
  const product = useMemo(
    () => findProduct(catalog.products, productId),
    [catalog.products, productId]
  );
  const id = product?.id ?? null;

  useEffect(() => {
    if (product && (slug !== product.slug || productId !== String(product.id)))
      void navigate(
        { pathname: productPath(product), search, hash },
        { replace: true, preventScrollReset: true }
      );
  }, [product, productId, slug, search, hash, navigate]);

  useEffect(() => {
    if (id !== null) useProductActivity.getState().markViewed(id);
  }, [id]);

  const origin = SITE_URL || window.location.origin;
  // Products the Shop also sells are indexed there: noindex here, canonical on the Shop.
  const indexing = productIndexing(product);
  usePageMeta({
    title: product?.title ?? (catalog.isPending ? undefined : t("product.notFoundTitle")),
    description: product?.description.slice(0, 160),
    image: product?.thumbnail,
    canonicalPath: product ? productPath(product) : undefined,
    canonicalUrl: indexing.canonicalUrl,
    noIndex: indexing.noIndex,
    jsonLd: product
      ? productJsonLd(product, {
          url: `${origin}${productPath(product)}`,
          category: categoryLabel(product.category),
        })
      : null,
  });

  if (catalog.isError)
    return (
      <PageContainer>
        <ErrorState title={t("catalog.loadError")} onRetry={() => void catalog.refetch()} />
      </PageContainer>
    );

  if (catalog.isPending)
    return (
      <PageContainer>
        <ProductSkeleton />
      </PageContainer>
    );

  if (!product)
    return (
      <PageContainer>
        <PageHeader
          title={t("product.notFoundTitle")}
          breadcrumbs={[
            { label: t("common.home"), to: "/" },
            { label: t("nav.products"), to: "/products" },
          ]}
        />
        <EmptyState
          icon={<SearchX />}
          title={t("catalog.categoryNotFoundHint")}
          description={t("product.notFoundBody")}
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

  return <ProductDetail key={product.id} product={product} />;
}

function ProductDetail({ product }: { product: Product }) {
  const { t } = useI18n();
  const categoryLabel = useCategoryLabel();
  const { products, byId } = useCatalog();
  const recentIds = useProductActivity((state) => state.recentlyViewed);
  const [tab, setTab] = useState<ProductTab>("description");

  const related = useMemo(() => relatedProducts(products, product, 8), [products, product]);
  const recent = useMemo(
    () =>
      recentIds
        .filter((id) => id !== product.id)
        .map((id) => byId.get(id))
        .filter((item): item is Product => item !== undefined)
        .slice(0, 8),
    [recentIds, byId, product.id]
  );

  return (
    <PageContainer className="flex flex-col gap-12 md:gap-16">
      <div>
        <Breadcrumbs
          className="mb-6"
          items={[
            { label: t("common.home"), to: "/" },
            { label: t("nav.products"), to: "/products" },
            { label: categoryLabel(product.category), to: categoryPath(product.category) },
            { label: <span className="line-clamp-1 max-w-[16rem]">{product.title}</span> },
          ]}
        />
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <ProductGallery product={product} />
          <ProductInfo product={product} />
        </div>
      </div>

      <section aria-label={t("product.tabs.label")} className="scroll-mt-24 lg:scroll-mt-44">
        <ProductDetailsTabs product={product} tab={tab} onTabChange={setTab} />
      </section>

      <ProductRail title={t("product.related")} products={related} />
      <ProductRail
        title={t("product.recentlyViewed")}
        products={recent}
        action={
          <button
            type="button"
            onClick={() => useProductActivity.getState().clearRecent()}
            className="cursor-pointer text-sm font-medium text-fg-muted hover:text-fg hover:underline"
          >
            {t("common.clear")}
          </button>
        }
      />
    </PageContainer>
  );
}
