import type { ReactNode } from "react";
import { ChevronDown, Gift } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useIsLargeScreen } from "@nb/platform/hooks/useMediaQuery";
import { Card } from "@nb/ui";
import type { CartTotals } from "@/entities/cart";
import type { FulfilmentMethod } from "@/entities/order";
import { ProductImage, useColorLabel, variantLabel } from "@/entities/product";
import type { CartPricing } from "@/features/cart-pricing/useCartPricing";
import { TotalsList } from "@/features/cart-pricing/TotalsList";
import { AppliedOffers } from "@/features/promo-code/AppliedOffers";
import { PromoCodeForm } from "@/features/promo-code/PromoCodeForm";

function SummaryBody({
  pricing,
  totals,
  method,
  deliveryHint,
}: {
  pricing: CartPricing;
  totals: CartTotals;
  method: FulfilmentMethod;
  deliveryHint?: ReactNode;
}) {
  const { t, formatMoney } = useI18n();
  const colorLabel = useColorLabel();
  return (
    <div className="flex flex-col gap-5">
      <ul
        aria-label={t("checkout.summary.items")}
        className="flex max-h-80 flex-col gap-3 overflow-y-auto pe-1"
      >
        {pricing.priced.available.map((item) => (
          <li key={item.line.key} className="flex items-center gap-3">
            <span className="relative w-14 shrink-0">
              <ProductImage product={item.product} />
              <span
                className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-fg px-1 text-[0.6875rem] font-semibold text-bg tabular-nums"
                aria-hidden="true"
              >
                {item.line.quantity}
              </span>
            </span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="line-clamp-2 font-medium text-fg">{item.product.title}</span>
              <span className="block text-xs text-fg-subtle">
                {[
                  item.variant ? variantLabel(item.variant, colorLabel) : null,
                  t("checkout.summary.quantity", { count: item.line.quantity }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            <span className="text-sm font-medium text-fg tabular-nums">
              {formatMoney(item.lineTotal)}
            </span>
          </li>
        ))}
        {pricing.priced.gifts.map((gift) => (
          <li key={`gift-${gift.id}`} className="flex items-center gap-3">
            <span className="w-14 shrink-0">
              <ProductImage product={gift} />
            </span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="line-clamp-2 font-medium text-fg">{gift.title}</span>
              <span className="flex items-center gap-1 text-xs font-medium text-accent-soft-fg">
                <Gift className="size-3.5" aria-hidden="true" />
                {t("cart.line.gift")}
              </span>
            </span>
            <span className="text-sm font-medium text-success">{t("cart.line.freePrice")}</span>
          </li>
        ))}
      </ul>
      <PromoCodeForm pricing={pricing} />
      <AppliedOffers pricing={pricing} />
      <TotalsList
        totals={totals}
        savings={pricing.priced.savings}
        method={method}
        deliveryHint={deliveryHint}
        totalLabel={t("orders.totals.total")}
      />
    </div>
  );
}

/** Always-visible order summary: a card beside the steps, collapsible at the top on phones. */
export function CheckoutSummary(props: {
  pricing: CartPricing;
  totals: CartTotals;
  method: FulfilmentMethod;
  deliveryHint?: ReactNode;
}) {
  const { t, formatMoney } = useI18n();
  const large = useIsLargeScreen();
  if (large)
    return (
      <Card className="p-6 lg:sticky lg:top-32">
        <h2 className="mb-5 text-lg font-semibold text-fg">{t("checkout.summary.title")}</h2>
        <SummaryBody {...props} />
      </Card>
    );
  return (
    <details className="group rounded-2xl border border-border bg-surface shadow-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 text-sm font-medium text-primary">
          {t("checkout.summary.show")}
          <ChevronDown
            className="size-4 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </span>
        <span className="font-semibold text-fg tabular-nums">
          {formatMoney(props.totals.total)}
        </span>
      </summary>
      <div className="border-t border-border p-4">
        <SummaryBody {...props} />
      </div>
    </details>
  );
}
