import { Link } from "react-router";
import { ArrowRight, Lock, Star } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { Card, buttonVariants } from "@nb/ui";
import { deliveryEstimate, type CartTotals } from "@/entities/cart";
import type { CartPricing } from "@/features/cart-pricing/useCartPricing";
import { TotalsList } from "@/features/cart-pricing/TotalsList";
import { usePointsToEarn } from "@/features/cart-pricing/usePointsToEarn";
import { AppliedOffers } from "@/features/promo-code/AppliedOffers";
import { PromoCodeForm } from "@/features/promo-code/PromoCodeForm";

export function CartSummary({
  pricing,
  totals,
  onCheckout,
}: {
  pricing: CartPricing;
  totals: CartTotals;
  onCheckout: () => void;
}) {
  const { t, formatDate } = useI18n();
  const estimate = deliveryEstimate("standard", new Date(pricing.now));
  const { points, signedIn } = usePointsToEarn(totals);
  const canCheckout = pricing.priced.available.length > 0;

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-6 lg:sticky lg:top-32">
      <h2 className="text-lg font-semibold text-fg">{t("cart.summary.title")}</h2>
      <PromoCodeForm pricing={pricing} />
      <AppliedOffers pricing={pricing} />
      {pricing.isFirstOrder && !pricing.codes.length && (
        <p className="-mt-2 text-xs text-fg-muted">{t("cart.promo.welcomeHint")}</p>
      )}
      <TotalsList
        totals={totals}
        savings={pricing.priced.savings}
        deliveryHint={t("cart.summary.deliveryArrives", {
          from: formatDate(estimate.from),
          to: formatDate(estimate.to),
        })}
      />
      <p className="-mt-2 text-xs text-fg-subtle">{t("cart.summary.taxNote")}</p>
      {points > 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2.5 text-sm text-accent-soft-fg">
          <Star className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {signedIn ? (
              t("cart.summary.points", { points })
            ) : (
              <Trans
                k="cart.summary.pointsGuest"
                values={{ points }}
                tags={{
                  login: (children) => (
                    <Link
                      to="/login?redirect=%2Fcart"
                      className="font-semibold underline underline-offset-2"
                    >
                      {children}
                    </Link>
                  ),
                }}
              />
            )}
          </span>
        </p>
      )}
      {canCheckout ? (
        <button
          type="button"
          onClick={onCheckout}
          className={buttonVariants({ size: "lg", className: "w-full" })}
        >
          <Lock aria-hidden="true" />
          {t("cart.goToCheckout")}
          <ArrowRight className="flip-rtl" aria-hidden="true" />
        </button>
      ) : (
        <p className="text-sm text-fg-muted" role="status">
          {t("cart.checkoutUnavailable")}
        </p>
      )}
      <Link to="/products" className="text-center text-sm font-medium text-primary hover:underline">
        {t("cart.continueShopping")}
      </Link>
    </Card>
  );
}
