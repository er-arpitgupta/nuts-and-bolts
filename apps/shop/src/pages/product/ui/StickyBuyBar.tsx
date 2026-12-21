import { useEffect, useState, type RefObject } from "react";
import { Link } from "react-router";
import { BellRing, CalendarClock, ShoppingBag } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button, buttonVariants } from "@nb/ui";
import {
  ProductImage,
  ProductPrice,
  useProductActivity,
  type RetailProduct,
} from "@/entities/product";
import type { PurchaseForm } from "@/features/purchase/usePurchaseForm";

const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Phones (experiment "pdp-buy-box" = "sticky"): a bar above the tab bar with the price and the
 * buy button, shown once the buy box has been scrolled past. It uses the same form, so options
 * are validated the same way (focus moves to a missing size).
 */
export function StickyBuyBar({
  product,
  form,
  targetRef,
}: {
  product: RetailProduct;
  form: PurchaseForm;
  /** The buy box's buttons: the bar shows while they are above the screen. */
  targetRef: RefObject<HTMLElement | null>;
}) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const comparing = useProductActivity((state) => state.compare.length > 0);

  useEffect(() => {
    const target = targetRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.top < 0));
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetRef]);

  if (form.state === "underage") return null;

  const scrollToBuyBox = () =>
    targetRef.current?.scrollIntoView({
      block: "center",
      behavior: reducedMotion() ? "auto" : "smooth",
    });

  let action;
  if (form.state === "soldOut")
    action = (
      <Button
        size="sm"
        variant="secondary"
        onClick={scrollToBuyBox}
        icon={<BellRing aria-hidden="true" />}
      >
        {t("alerts.backInStock.submit")}
      </Button>
    );
  else if (form.state === "limit")
    action = (
      <Link to="/cart" className={buttonVariants({ size: "sm", variant: "secondary" })}>
        {t("card.viewCart")}
      </Link>
    );
  else
    action = (
      <Button
        size="sm"
        onClick={() => form.submit("cart")}
        icon={
          form.state === "preorder" ? (
            <CalendarClock aria-hidden="true" />
          ) : (
            <ShoppingBag aria-hidden="true" />
          )
        }
      >
        {form.state === "preorder" ? t("card.preorder") : t("card.addToCart")}
      </Button>
    );

  return (
    <aside
      aria-label={t("product.sticky.label")}
      inert={!visible}
      className={cn(
        "fixed inset-x-0 z-30 border-t border-border bg-surface/95 px-4 py-2.5 shadow-pop backdrop-blur-xl transition-transform duration-300 ease-(--ease-out-expo) md:hidden print:hidden",
        comparing
          ? "bottom-[calc(9.5rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(3.5rem+env(safe-area-inset-bottom))]",
        visible ? "translate-y-0" : "pointer-events-none translate-y-[200%]"
      )}
    >
      <div className="flex items-center gap-3">
        <span className="w-11 shrink-0" aria-hidden="true">
          <ProductImage product={product} className="rounded-lg" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg">{product.title}</p>
          <ProductPrice product={product} size="sm" />
        </div>
        {action}
      </div>
    </aside>
  );
}
