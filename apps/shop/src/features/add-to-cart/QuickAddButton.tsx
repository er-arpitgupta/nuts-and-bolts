import { Link } from "react-router";
import { ShoppingBag } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import { Button, buttonVariants, toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import { cartActions, maxQuantityFor, useCartStore } from "@/entities/cart";
import { productPath, type RetailProduct } from "@/entities/product";

/**
 * One-tap add to cart for product cards. Products with options (colour/size) or an age check go to
 * the product page instead ("Choose options"); sold-out products show a disabled button, and
 * products that are not out yet are pre-ordered.
 */
export function QuickAddButton({
  product,
  className,
  size = "sm",
}: {
  product: RetailProduct;
  className?: string;
  size?: "sm" | "md";
}) {
  const { t } = useI18n();
  const bump = useUiStore((state) => state.bumpCart);
  const inCart = useCartStore(
    (state) =>
      state.lines.find((line) => line.productId === product.id && !line.variantId)?.quantity ?? 0
  );
  const max = maxQuantityFor(product, null);
  const buttonSize = size === "sm" ? "sm" : "md";

  if (product.variants.length || product.ageRestricted)
    return (
      <Link
        to={productPath(product)}
        className={buttonVariants({
          variant: "secondary",
          size: buttonSize,
          className: cn("w-full", className),
        })}
      >
        {t("card.chooseOptions")}
      </Link>
    );

  const soldOut = max === 0;
  const limitReached = !soldOut && inCart >= max;
  return (
    <Button
      variant={product.preorderDate ? "secondary" : "primary"}
      size={buttonSize}
      className={cn("w-full", className)}
      disabled={soldOut || limitReached}
      aria-label={soldOut ? undefined : t("card.addNamed", { name: product.title })}
      title={limitReached ? t("card.maxReached", { count: max }) : undefined}
      icon={soldOut ? undefined : <ShoppingBag aria-hidden="true" />}
      onClick={() => {
        cartActions.add(product, { quantity: 1 });
        bump();
        track("add_to_cart", { productId: product.id, quantity: 1, price: product.price });
        toast.success(t("card.added"), {
          description: product.title,
          action: { label: t("card.viewCart"), onClick: openCart },
        });
      }}
    >
      {soldOut
        ? t("card.soldOut")
        : product.preorderDate
          ? t("card.preorder")
          : t("card.addToCart")}
    </Button>
  );
}
