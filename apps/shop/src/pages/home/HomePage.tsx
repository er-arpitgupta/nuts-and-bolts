import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { APP_NAME, SITE_URL, SUPPORT_EMAIL, SUPPORT_PHONE } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { ErrorState, PageContainer, Skeleton } from "@nb/ui";
import { commerceConfig } from "@nb/commerce/config";
import { useExperiment } from "@/entities/analytics";
import { useCurrentCustomer } from "@/entities/customer";
import { useCustomerOrders } from "@/entities/order";
import { useCatalog, useProductActivity } from "@/entities/product";
import { freeShippingThreshold, liveFlashSales, usePromotions } from "@/entities/promotion";
import {
  bestSellers,
  livePricing,
  newArrivals,
  purchasedProductIds,
  recommendFor,
  topBrands,
  topDeals,
  trending,
} from "@/entities/recommendation";
import { useWishlistStore } from "@/entities/wishlist";
import { FlashSaleStrip } from "@/widgets/flash-sales/FlashSaleStrip";
import { ProductRail } from "@/widgets/product-rail/ProductRail";
import {
  SLIDE_GROUPS,
  categoryTiles,
  groupPicks,
  heroSlideOrder,
  resolveProducts,
} from "./model/home";
import { CategoryTiles } from "./ui/CategoryTiles";
import { HeroCarousel, type HeroSlide } from "./ui/HeroCarousel";
import { BrandStrip, EditorialTeaser, TrustStrip } from "./ui/HomeSections";
import { WelcomeBack } from "./ui/WelcomeBack";

const DEFAULT_SAVING = 25;

/** "View all" link of a rail; its accessible name says which section it opens. */
function ViewAll({ to, section }: { to: string; section: string }) {
  const { t } = useI18n();
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      aria-label={t("home.rails.viewAllNamed", { section })}
    >
      {t("common.viewAll")}
      <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
    </Link>
  );
}

/** Storefront home: campaigns, flash deals, categories, personal and merchandised rails. */
export default function HomePage() {
  const { t, formatMoney, formatPercent } = useI18n();
  const customer = useCurrentCustomer();
  const catalog = useCatalog();
  const promotions = usePromotions();
  const heroVariant = useExperiment("home-hero");
  const recentIds = useProductActivity((state) => state.recentlyViewed);
  const wishlist = useWishlistStore((state) => state.items);
  const orders = useCustomerOrders(customer?.id);
  const [now] = useState(() => Date.now());
  const { products, byId, isPending, isError } = catalog;
  const groups = commerceConfig().categoryGroups;

  const flashSales = useMemo(() => liveFlashSales(promotions, now), [promotions, now]);
  const deals = useMemo(() => topDeals(products, promotions, now), [products, promotions, now]);
  const bestSaving = deals.reduce(
    (max, product) => Math.max(max, livePricing(product, promotions, now).percent),
    0
  );
  const rails = useMemo(() => {
    const best = bestSellers(
      products.filter((product) => product.stock > 0),
      8
    );
    const bestIds = new Set(best.map((product) => product.id));
    return {
      best,
      fresh: newArrivals(products, now, 8),
      trend: trending(
        products.filter((product) => !bestIds.has(product.id)),
        now
      ),
    };
  }, [products, now]);
  // Products already in the best-sellers rail are left out, so the two rails never repeat.
  const recommended = useMemo(
    () =>
      recommendFor(
        products,
        {
          recentlyViewed: recentIds,
          wishlist: wishlist.map((item) => item.productId),
          purchased: purchasedProductIds(orders),
        },
        { exclude: rails.best.map((product) => product.id) }
      ),
    [products, recentIds, wishlist, orders, rails.best]
  );
  const recent = useMemo(() => resolveProducts(recentIds, byId), [recentIds, byId]);
  const tiles = useMemo(() => categoryTiles(products, groups), [products, groups]);
  const brands = useMemo(() => topBrands(products, 12), [products]);
  const threshold = freeShippingThreshold(promotions, now);

  const slides = useMemo<HeroSlide[]>(() => {
    const percent = formatPercent((bestSaving || DEFAULT_SAVING) / 100);
    return heroSlideOrder(heroVariant).map((id) => {
      const group = groups.find((candidate) => candidate.id === SLIDE_GROUPS[id]) ?? null;
      return {
        id,
        href: group ? `/products?category=${group.categories.join(",")}` : "/deals",
        products: group ? groupPicks(products, group) : deals.slice(0, 3),
        values: id === "deals" ? { percent } : undefined,
      };
    });
  }, [heroVariant, groups, products, deals, bestSaving, formatPercent]);

  const origin = SITE_URL || window.location.origin;
  usePageMeta({
    title: t("home.title"),
    description: t("home.metaDescription"),
    canonicalPath: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${origin}/#organization`,
          name: APP_NAME,
          url: `${origin}/`,
          logo: `${origin}/favicon.svg`,
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            email: SUPPORT_EMAIL,
            telephone: SUPPORT_PHONE,
          },
        },
        {
          "@type": "WebSite",
          "@id": `${origin}/#website`,
          name: APP_NAME,
          url: `${origin}/`,
          publisher: { "@id": `${origin}/#organization` },
          potentialAction: {
            "@type": "SearchAction",
            target: `${origin}/search?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
      ],
    },
  });

  return (
    <PageContainer className="flex flex-col gap-12 md:gap-16">
      <h1 className="sr-only">{`${APP_NAME}: ${t("home.title")}`}</h1>
      <div className="flex flex-col gap-6">
        {isPending ? (
          <Skeleton className="h-[34rem] rounded-3xl sm:h-[28rem]" />
        ) : (
          <HeroCarousel slides={slides} />
        )}
        {customer && <WelcomeBack customer={customer} />}
      </div>

      {isError ? (
        <ErrorState title={t("catalog.loadError")} onRetry={() => void catalog.refetch()} />
      ) : (
        <>
          <FlashSaleStrip sales={flashSales} />
          <CategoryTiles tiles={tiles} loading={isPending} />
          <ProductRail
            title={
              recommended.personalised
                ? t("home.rails.recommendedTitle")
                : t("home.rails.popularTitle")
            }
            description={
              recommended.personalised
                ? t("home.rails.recommendedBody")
                : t("home.rails.popularBody")
            }
            products={recommended.products}
            loading={isPending}
          />
          <ProductRail
            title={t("home.rails.dealsTitle")}
            description={t("home.rails.dealsBody")}
            action={<ViewAll to="/deals" section={t("home.rails.dealsTitle")} />}
            products={deals}
            loading={isPending}
          />
          <TrustStrip freeShippingFrom={threshold !== null ? formatMoney(threshold) : null} />
          <ProductRail
            title={t("home.rails.newTitle")}
            description={t("home.rails.newBody")}
            action={<ViewAll to="/new" section={t("home.rails.newTitle")} />}
            products={rails.fresh}
            loading={isPending}
          />
          <ProductRail
            title={t("home.rails.bestTitle")}
            description={t("home.rails.bestBody")}
            action={<ViewAll to="/bestsellers" section={t("home.rails.bestTitle")} />}
            products={rails.best}
            loading={isPending}
          />
          <EditorialTeaser />
          <ProductRail
            title={t("home.rails.trendingTitle")}
            description={t("home.rails.trendingBody")}
            products={rails.trend}
            loading={isPending}
          />
          <BrandStrip brands={brands} />
          {recent.length > 0 && (
            <ProductRail
              title={t("home.rails.recentTitle")}
              description={t("home.rails.recentBody")}
              action={
                <button
                  type="button"
                  onClick={() => useProductActivity.getState().clearRecent()}
                  className="cursor-pointer text-sm font-medium text-fg-muted hover:text-fg hover:underline"
                >
                  {t("common.clear")}
                </button>
              }
              products={recent}
            />
          )}
        </>
      )}
    </PageContainer>
  );
}
