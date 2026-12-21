import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { SearchX } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Breadcrumbs,
  EmptyState,
  ErrorState,
  PageContainer,
  PageHeader,
  buttonVariants,
  type Crumb,
} from "@nb/ui";
import { commerceConfig } from "@nb/commerce/config";
import { SearchBox } from "@nb/commerce/search";
import { track, useExperiment } from "@/entities/analytics";
import {
  categoryPath,
  findProduct,
  groupOfCategory,
  productPath,
  relatedProducts,
  useCatalog,
  useCategoryLabel,
  useProductActivity,
  type RetailProduct,
} from "@/entities/product";
import { freeShippingThreshold, usePromotions } from "@/entities/promotion";
import { alsoViewed, boughtTogether, livePricing } from "@/entities/recommendation";
import {
  combinedRating,
  fitSummary,
  publishedReviews,
  reviewEntries,
  useReviewStore,
} from "@/entities/review";
import { usePurchaseForm } from "@/features/purchase/usePurchaseForm";
import { SizeGuideDialog } from "@/features/size-guide/SizeGuideDialog";
import { ProductRail } from "@/widgets/product-rail/ProductRail";
import { productJsonLd } from "./model/product";
import { BundleOffer } from "./ui/BundleOffer";
import { BuyBox } from "./ui/BuyBox";
import { ProductDetails, type ProductTab } from "./ui/ProductDetails";
import { ProductGallery } from "./ui/ProductGallery";
import { ProductSkeleton } from "./ui/ProductSkeleton";
import { StickyBuyBar } from "./ui/StickyBuyBar";

const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Product detail page: `/product/:productId/:slug?` (the slug is corrected to the canonical one). */
export default function ProductPage() {
  const { t } = useI18n();
  const { productId, slug } = useParams();
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const catalog = useCatalog();
  const categoryLabel = useCategoryLabel();
  const promotions = usePromotions();
  const reviews = useReviewStore((state) => state.reviews);
  const [now] = useState(() => Date.now());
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

  const published = useMemo(
    () => (product ? publishedReviews(reviews, product.id) : []),
    [reviews, product]
  );
  const pricing = product ? livePricing(product, promotions, now) : null;
  const viewEvent =
    product && pricing
      ? JSON.stringify({ productId: product.id, price: pricing.price, category: product.category })
      : "";
  useEffect(() => {
    if (viewEvent) track("view_item", JSON.parse(viewEvent) as Record<string, string | number>);
  }, [viewEvent]);

  const origin = SITE_URL || window.location.origin;
  usePageMeta({
    title: product?.title ?? (catalog.isPending ? undefined : t("product.notFoundTitle")),
    description: product?.description.slice(0, 160),
    image: product?.thumbnail,
    canonicalPath: product ? productPath(product) : undefined,
    noIndex: !product && !catalog.isPending,
    jsonLd:
      product && pricing
        ? productJsonLd(product, {
            url: `${origin}${productPath(product)}`,
            category: categoryLabel(product.category),
            price: pricing.price,
            priceValidUntil: pricing.flash?.endsAt ?? null,
            rating: combinedRating(product, published),
            reviews: reviewEntries(product, published),
          })
        : null,
  });

  if (catalog.isError && !product)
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
            { label: t("shell.allProducts"), to: "/products" },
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

function ProductDetail({ product }: { product: RetailProduct }) {
  const { t } = useI18n();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const idPrefix = useId();
  const categoryLabel = useCategoryLabel();
  const { products, byId } = useCatalog();
  const promotions = usePromotions();
  const buyBoxVariant = useExperiment("pdp-buy-box");
  const recentIds = useProductActivity((state) => state.recentlyViewed);
  const reviews = useReviewStore((state) => state.reviews);
  const questions = useReviewStore((state) => state.questions);
  const actionsRef = useRef<HTMLDivElement>(null);
  const [now] = useState(() => Date.now());
  const writeRequested = params.get("review") === "write";
  const [tab, setTab] = useState<ProductTab>(() =>
    writeRequested || location.hash === "#reviews"
      ? "reviews"
      : location.hash === "#questions"
        ? "questions"
        : "description"
  );
  const [writing, setWriting] = useState(writeRequested);
  const [sizeGuide, setSizeGuide] = useState(false);

  const form = usePurchaseForm(product, {
    initialVariantId: params.get("variant"),
    source: "pdp",
    idPrefix,
    onVariantChange: (variant) =>
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (variant) next.set("variant", variant.id);
          else next.delete("variant");
          return next;
        },
        { replace: true, preventScrollReset: true }
      ),
  });

  const published = useMemo(() => publishedReviews(reviews, product.id), [reviews, product.id]);
  const rating = combinedRating(product, published);
  const fit = useMemo(() => fitSummary(published), [published]);
  const questionCount = questions.filter(
    (question) => question.productId === product.id && question.status === "published"
  ).length;
  const related = useMemo(() => relatedProducts(products, product, 8), [products, product]);
  const also = useMemo(
    () => alsoViewed(products, product, { exclude: related.map((item) => item.id) }),
    [products, product, related]
  );
  const companions = useMemo(
    () => (product.ageRestricted ? [] : boughtTogether(products, product, 2)),
    [products, product]
  );
  const recent = useMemo(
    () =>
      recentIds
        .filter((recentId) => recentId !== product.id)
        .map((recentId) => byId.get(recentId))
        .filter((item): item is RetailProduct => item !== undefined)
        .slice(0, 8),
    [recentIds, byId, product.id]
  );

  const group = groupOfCategory(product.category, commerceConfig().categoryGroups);
  const crumbs: Crumb[] = [
    { label: t("common.home"), to: "/" },
    ...(group && group.categories.length > 1
      ? [
          {
            label: t(`catalog.group.${group.id}` as MessageKey),
            to: `/products?category=${group.categories.join(",")}`,
          },
        ]
      : []),
    { label: categoryLabel(product.category), to: categoryPath(product.category) },
    { label: <span className="line-clamp-1 max-w-[16rem]">{product.title}</span> },
  ];

  const changeWriting = (next: boolean) => {
    setWriting(next);
    if (!next && params.has("review"))
      setParams(
        (previous) => {
          const copy = new URLSearchParams(previous);
          copy.delete("review");
          return copy;
        },
        { replace: true, preventScrollReset: true }
      );
  };

  const readReviews = () => {
    setTab("reviews");
    // After the tab (or accordion item) has opened.
    requestAnimationFrame(() =>
      document
        .getElementById("reviews")
        ?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" })
    );
  };

  return (
    <PageContainer
      className={
        buyBoxVariant === "sticky"
          ? "flex flex-col gap-12 pb-28 md:gap-16 md:pb-10"
          : "flex flex-col gap-12 md:gap-16"
      }
    >
      <div>
        <Breadcrumbs className="mb-6" items={crumbs} />
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <ProductGallery product={product} />
          <BuyBox
            product={product}
            form={form}
            rating={rating}
            onReadReviews={readReviews}
            onOpenSizeGuide={() => setSizeGuide(true)}
            actionsRef={actionsRef}
          />
        </div>
      </div>

      {companions.length > 0 && (
        <BundleOffer product={product} form={form} companions={companions} />
      )}

      <section
        id="reviews"
        aria-label={t("product.tabs.label")}
        className="scroll-mt-24 lg:scroll-mt-44"
      >
        <ProductDetails
          product={product}
          tab={tab}
          onTabChange={setTab}
          reviewCount={rating.count}
          questionCount={questionCount}
          writing={writing}
          onWritingChange={changeWriting}
          freeShippingFrom={freeShippingThreshold(promotions, now)}
        />
      </section>

      <ProductRail title={t("product.related")} products={related} />
      <ProductRail title={t("product.alsoViewed")} products={also} />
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

      {product.sizeGuide && (
        <SizeGuideDialog
          product={product}
          open={sizeGuide}
          onClose={() => setSizeGuide(false)}
          fit={fit}
        />
      )}
      {buyBoxVariant === "sticky" && (
        <StickyBuyBar product={product} form={form} targetRef={actionsRef} />
      )}
    </PageContainer>
  );
}
