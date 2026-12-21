import { Link } from "react-router";
import { CalendarClock, ShoppingBag, Zap } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Button, buttonVariants } from "@nb/ui";
import { ADULT_AGE } from "@/entities/customer";
import type { RetailProduct } from "@/entities/product";
import { BackInStockForm } from "@/features/product-alerts/BackInStockForm";
import type { PurchaseForm } from "./usePurchaseForm";

/**
 * The buy buttons for the current choice: "Add to cart" and "Buy now", "Pre-order" with the
 * release date, a back-in-stock alert when sold out, the per-order limit, or the age restriction.
 */
export function PurchaseActions({
  product,
  form,
  showBuyNow = true,
  className,
}: {
  product: RetailProduct;
  form: PurchaseForm;
  showBuyNow?: boolean;
  className?: string;
}) {
  const { t, formatDate } = useI18n();

  if (form.state === "soldOut")
    return (
      <div className={className}>
        <BackInStockForm
          product={product}
          variantId={form.complete ? form.variantId : null}
          variantLabel={form.complete ? form.variantLabel : null}
          price={form.live.price}
        />
      </div>
    );

  if (form.state === "underage")
    return (
      <Alert tone="warning" className={className}>
        {t("product.ageGate.blocked", { age: ADULT_AGE })}
      </Alert>
    );

  if (form.state === "limit")
    return (
      <div className={cn("flex flex-col gap-2", className)}>
        <Button size="lg" disabled className="w-full">
          {t("card.maxReached", { count: product.maxPerOrder })}
        </Button>
        <p className="text-sm text-fg-muted">
          {t("product.buy.inCart", { count: form.inCart })}{" "}
          <Link to="/cart" className="font-medium text-primary hover:underline">
            {t("card.viewCart")}
          </Link>
        </p>
      </div>
    );

  const preorder = form.state === "preorder";
  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Button
          size="lg"
          className="w-full sm:flex-1"
          icon={
            preorder ? <CalendarClock aria-hidden="true" /> : <ShoppingBag aria-hidden="true" />
          }
          onClick={() => form.submit("cart")}
        >
          {preorder ? t("card.preorder") : t("card.addToCart")}
        </Button>
        {showBuyNow && !preorder && (
          <Button
            size="lg"
            variant="secondary"
            className="w-full sm:flex-1"
            icon={<Zap aria-hidden="true" />}
            onClick={() => form.submit("buyNow")}
          >
            {t("product.buy.buyNow")}
          </Button>
        )}
      </div>
      {preorder && product.preorderDate && (
        <p className="text-sm text-fg-muted">
          {t("product.buy.preorderNote", { date: formatDate(product.preorderDate, "long") })}
        </p>
      )}
      {form.inCart > 0 && (
        <p className="text-xs text-fg-subtle">
          {t("product.buy.inCart", { count: form.inCart })}{" "}
          <Link to="/cart" className={buttonVariants({ variant: "link", size: "sm" })}>
            {t("card.viewCart")}
          </Link>
        </p>
      )}
      {form.ageDialog}
    </div>
  );
}
