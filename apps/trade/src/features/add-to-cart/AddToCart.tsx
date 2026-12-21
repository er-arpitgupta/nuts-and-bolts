import { useState } from "react";
import { Link, useLocation } from "react-router";
import { Check, LogIn, ShoppingCart } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import { Button, QuantityStepper, buttonVariants, toast } from "@nb/ui";
import { cartActions, useCartStore } from "@/entities/cart";
import { MAX_LINE_QTY, normalizeQuantity, type Product } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";

/**
 * Quantity + "Add to cart". Quantities follow the product's MOQ and pack size; guests get a
 * "Sign in to buy" link instead. `variant="compact"` is the product-card version.
 */
export function AddToCart({
  product,
  variant = "full",
  className,
  quantity: controlledQuantity,
  onQuantityChange,
}: {
  product: Product;
  variant?: "full" | "compact";
  className?: string;
  /** Optional controlled quantity (e.g. the product page prices the selected quantity). */
  quantity?: number;
  onQuantityChange?: (quantity: number) => void;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const { pathname, search } = useLocation();
  const [internalQuantity, setInternalQuantity] = useState(product.moq);
  const quantity = controlledQuantity ?? internalQuantity;
  const setQuantity = (next: number) => {
    setInternalQuantity(next);
    onQuantityChange?.(next);
  };
  const [justAdded, setJustAdded] = useState(false);
  const inCart = useCartStore((state) =>
    user ? (state.carts[user.id]?.find((line) => line.productId === product.id)?.quantity ?? 0) : 0
  );
  const bumpCart = useUiStore((state) => state.bumpCart);

  if (!user) {
    return (
      <Link
        to={`/login?redirect=${encodeURIComponent(pathname + search)}`}
        className={buttonVariants({
          variant: "secondary",
          size: variant === "compact" ? "sm" : "lg",
          className: cn("w-full", className),
        })}
      >
        <LogIn aria-hidden="true" />
        {t("catalog.signInToBuy")}
      </Link>
    );
  }

  const add = () => {
    cartActions.add(user.id, product, quantity);
    bumpCart();
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
    toast.success(t("product.addedToCart", { name: product.title }), {
      action: { label: t("cart.viewCart"), onClick: openCart },
    });
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {/* Wraps the button under the stepper when the card is too narrow for both. */}
      <div className="flex flex-wrap items-center gap-2">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          min={product.moq}
          step={product.packSize}
          max={MAX_LINE_QTY}
          normalize={(raw) => normalizeQuantity(product, raw)}
          label={t("common.quantityFor", { name: product.title })}
          size={variant === "compact" ? "sm" : "md"}
        />
        <Button
          onClick={add}
          size={variant === "compact" ? "sm" : "md"}
          className={cn("flex-1", variant === "full" && "h-10 min-w-40")}
          aria-label={
            variant === "compact" ? t("product.addToCartNamed", { name: product.title }) : undefined
          }
          icon={
            justAdded ? (
              <Check className="animate-pop" aria-hidden="true" />
            ) : (
              <ShoppingCart aria-hidden="true" />
            )
          }
        >
          {justAdded ? t("product.added") : t("product.addToCart")}
        </Button>
      </div>
      {inCart > 0 && (
        <p className="animate-fade-in text-xs text-fg-subtle">
          {t("product.inCart", { count: inCart })}
        </p>
      )}
    </div>
  );
}
