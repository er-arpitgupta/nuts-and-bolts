import { useMemo } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Gift, Lock, ShoppingBag } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  PageContainer,
  PageHeader,
  Skeleton,
  buttonVariants,
} from "@nb/ui";
import { useExperiment } from "@/entities/analytics";
import { ProductImage, useCatalog } from "@/entities/product";
import { usePromotions } from "@/entities/promotion";
import { FreeShippingBar } from "@/features/cart-pricing/FreeShippingBar";
import { useCartPricing } from "@/features/cart-pricing/useCartPricing";
import { ProductRail } from "@/widgets/product-rail/ProductRail";
import { upsellProducts } from "./model/upsell";
import { CartLineItem } from "./ui/CartLineItem";
import { CartSummary } from "./ui/CartSummary";
import { GiftMessage } from "./ui/GiftMessage";
import { SavedForLater } from "./ui/SavedForLater";

function CartSkeleton() {
  const { t } = useI18n();
  return (
    <div aria-busy="true" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <p className="sr-only" role="status">
        {t("cart.loading")}
      </p>
      <div className="flex flex-col gap-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex gap-4">
            <Skeleton className="size-24 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-auto h-9 w-32" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

export default function CartPage() {
  const { t, formatMoney } = useI18n();
  usePageMeta({ title: t("cart.title"), noIndex: true });
  const navigate = useNavigate();
  const catalog = useCatalog();
  const promotions = usePromotions();
  const pricing = useCartPricing();
  const { items, priced, savedItems, count, isEmpty, progress } = pricing;
  const totals = pricing.totalsFor();
  const upsell = useExperiment("cart-upsell");
  const suggestions = useMemo(
    () => (upsell === "on" ? upsellProducts(catalog.products, items) : []),
    [upsell, catalog.products, items]
  );

  const header = (
    <PageHeader
      title={t("cart.title")}
      description={!isEmpty ? t("common.items", { count }) : undefined}
      breadcrumbs={[{ label: t("common.home"), to: "/" }, { label: t("cart.title") }]}
    />
  );

  if (!isEmpty && pricing.unresolved > 0 && catalog.isPending)
    return (
      <PageContainer>
        {header}
        <CartSkeleton />
      </PageContainer>
    );

  if (!isEmpty && catalog.isError && items.length === 0)
    return (
      <PageContainer>
        {header}
        <ErrorState onRetry={() => void catalog.refetch()} />
      </PageContainer>
    );

  if (isEmpty)
    return (
      <PageContainer>
        {header}
        <EmptyState
          icon={<ShoppingBag />}
          title={t("cart.emptyTitle")}
          description={t("cart.emptyBody")}
          action={
            <>
              <Link to="/deals" className={buttonVariants({})}>
                {t("cart.startShopping")}
              </Link>
              <Link to="/wishlist" className={buttonVariants({ variant: "secondary" })}>
                {t("shell.wishlist")}
              </Link>
            </>
          }
        />
        <SavedForLater items={savedItems} />
      </PageContainer>
    );

  const checkout = () => navigate("/checkout");
  const canCheckout = priced.available.length > 0;

  return (
    <PageContainer className="pb-28 md:pb-10">
      {header}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          {progress && (
            <Card className="mb-4 p-4">
              <FreeShippingBar progress={progress} />
            </Card>
          )}
          {priced.unavailable.length > 0 && (
            <Alert
              tone="warning"
              title={t("cart.unavailable.title", { count: priced.unavailable.length })}
              className="mb-4"
            >
              {t("cart.unavailable.body")}
            </Alert>
          )}
          <Card className="px-4 sm:px-6">
            <ul className="divide-y divide-border" aria-label={t("cart.itemsLabel")}>
              {items.map((item) => (
                <CartLineItem
                  key={item.line.key}
                  item={item}
                  promotions={promotions}
                  now={pricing.now}
                />
              ))}
              {priced.gifts.map((gift) => (
                <li key={`gift-${gift.id}`} className="flex animate-fade-up gap-4 py-5">
                  <div className="w-20 shrink-0 sm:w-28">
                    <ProductImage product={gift} />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-4">
                      <p className="font-medium text-fg">{gift.title}</p>
                      <span className="font-semibold text-success">{t("cart.line.freePrice")}</span>
                    </div>
                    <Badge tone="accent">
                      <Gift aria-hidden="true" />
                      {t("cart.line.gift")}
                    </Badge>
                    <p className="text-sm text-fg-muted">{t("cart.line.giftHint")}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <GiftMessage />
          <SavedForLater items={savedItems} />
        </div>
        <aside aria-label={t("cart.summary.title")}>
          <CartSummary pricing={pricing} totals={totals} onCheckout={() => void checkout()} />
        </aside>
      </div>

      {suggestions.length > 0 && (
        <ProductRail
          className="mt-16"
          title={t("cart.upsell.title")}
          description={t("cart.upsell.description")}
          products={suggestions}
        />
      )}

      {canCheckout && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-surface/95 px-4 py-3 shadow-raised backdrop-blur md:hidden print:hidden">
          <Link to="/checkout" className={buttonVariants({ size: "lg", className: "w-full" })}>
            <Lock aria-hidden="true" />
            {t("cart.checkoutTotal", { total: formatMoney(totals.total) })}
            <ArrowRight className="flip-rtl" aria-hidden="true" />
          </Link>
        </div>
      )}
    </PageContainer>
  );
}
