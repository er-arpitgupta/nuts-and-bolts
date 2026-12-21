import { useMemo } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { APP_NAME, SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { ErrorState, PageContainer } from "@nb/ui";
import { useOrders } from "@/entities/order";
import { useCatalog, useProductActivity } from "@/entities/product";
import { useCurrentCompany, useCurrentUser } from "@/entities/user";
import { ProductRail } from "@/widgets/product-rail/ProductRail";
import {
  frequentlyReordered,
  groupSummaries,
  maxTierDiscount,
  popularWithTradeBuyers,
  resolveProducts,
  volumeDeals,
} from "./model/home";
import { BenefitsStrip } from "./ui/BenefitsStrip";
import { CategoryGrid } from "./ui/CategoryGrid";
import { Hero } from "./ui/Hero";
import { GuestBanner, WelcomeBanner } from "./ui/WelcomeBanner";

const DEFAULT_MAX_DISCOUNT = 15;

function ViewAllLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      {label}
      <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
    </Link>
  );
}

export default function HomePage() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const catalog = useCatalog();
  const orders = useOrders();
  const recentIds = useProductActivity((state) => state.recentlyViewed);
  const { products, byId, isPending, isError } = catalog;
  const companyId = user?.companyId ?? null;

  const rails = useMemo(() => {
    const deals = volumeDeals(products);
    const reorders = companyId ? frequentlyReordered(byId, orders, companyId) : [];
    return {
      deals,
      reorders,
      // Guests and companies without orders yet see what trade buyers order most.
      popular: reorders.length
        ? []
        : popularWithTradeBuyers(products, orders, 8, new Set(deals.map((product) => product.id))),
    };
  }, [products, byId, orders, companyId]);
  const summaries = useMemo(() => groupSummaries(products), [products]);
  const recent = useMemo(() => resolveProducts(recentIds, byId), [recentIds, byId]);
  const maxDiscount = maxTierDiscount(products) || DEFAULT_MAX_DISCOUNT;

  const origin = SITE_URL || window.location.origin;
  usePageMeta({
    title: t("home.title"),
    description: t("home.metaDescription"),
    canonicalPath: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: APP_NAME,
      url: `${origin}/`,
      potentialAction: {
        "@type": "SearchAction",
        target: `${origin}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  });

  return (
    <PageContainer className="flex flex-col gap-12 md:gap-16">
      <div className="flex flex-col gap-6">
        <Hero productCount={products.length} maxDiscount={maxDiscount} loading={isPending} />
        {user ? <WelcomeBanner user={user} /> : <GuestBanner />}
      </div>

      {isError ? (
        <ErrorState title={t("catalog.loadError")} onRetry={() => void catalog.refetch()} />
      ) : (
        <>
          <CategoryGrid summaries={summaries} loading={isPending} />
          <ProductRail
            title={t("home.deals.title")}
            description={t("home.deals.description")}
            products={rails.deals}
            loading={isPending}
            morph
          />
        </>
      )}

      <BenefitsStrip maxDiscount={maxDiscount} />

      {!isError &&
        (rails.reorders.length > 0 ? (
          <ProductRail
            title={t("home.reorders.title")}
            description={
              company ? t("home.reorders.description", { company: company.name }) : undefined
            }
            action={<ViewAllLink to="/account/orders" label={t("home.reorders.history")} />}
            products={rails.reorders}
            morph
          />
        ) : (
          <ProductRail
            title={t("home.popular.title")}
            description={t("home.popular.description")}
            action={<ViewAllLink to="/products" label={t("common.viewAll")} />}
            products={rails.popular}
            loading={isPending}
            morph
          />
        ))}

      {recent.length > 0 && (
        <ProductRail
          title={t("product.recentlyViewed")}
          description={t("home.recent.description")}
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
    </PageContainer>
  );
}
