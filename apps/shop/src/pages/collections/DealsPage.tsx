import { useMemo, useState } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Badge } from "@nb/ui";
import { useCatalog } from "@/entities/product";
import { liveFlashSales, usePromotions } from "@/entities/promotion";
import {
  isOnSale,
  livePricing,
  promotionProducts,
  upcomingFlashSales,
} from "@/entities/recommendation";
import { FlashSaleSection, UpcomingFlashSale } from "@/widgets/flash-sales/FlashSaleSection";
import { CollectionPage } from "./ui/CollectionPage";

/** `/deals`: live flash sales with countdowns, the next flash sale, and every product on sale. */
export default function DealsPage() {
  const { t, formatPercent } = useI18n();
  const { products } = useCatalog();
  const promotions = usePromotions();
  const [now] = useState(() => Date.now());
  const live = useMemo(() => liveFlashSales(promotions, now), [promotions, now]);
  const upcoming = useMemo(() => upcomingFlashSales(promotions, now)[0] ?? null, [promotions, now]);
  const onSale = useMemo(
    () => products.filter((product) => isOnSale(product, promotions, now)),
    [products, promotions, now]
  );
  const best = onSale.reduce(
    (max, product) => Math.max(max, livePricing(product, promotions, now).percent),
    0
  );

  return (
    <CollectionPage
      id="deals"
      path="/deals"
      title={t("collections.deals.title")}
      description={t("collections.deals.description")}
      metaDescription={t("collections.deals.metaDescription")}
      products={onSale}
      defaultSort="discount"
      badge={
        best > 0 ? (
          <Badge tone="danger" className="text-sm">
            {t("collections.deals.saveUpTo", { percent: formatPercent(best / 100) })}
          </Badge>
        ) : undefined
      }
      listHeading={live.length || upcoming ? t("collections.deals.all") : undefined}
      before={
        live.length || upcoming ? (
          <div className="flex flex-col gap-6">
            {live.map((sale) => (
              <FlashSaleSection
                key={sale.id}
                sale={sale}
                products={promotionProducts(products, sale)}
              />
            ))}
            {upcoming && <UpcomingFlashSale sale={upcoming} />}
          </div>
        ) : undefined
      }
      empty={{
        title: t("collections.deals.emptyTitle"),
        body: t("collections.deals.emptyBody"),
      }}
    />
  );
}
