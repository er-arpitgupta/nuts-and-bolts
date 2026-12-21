import { useNavigate } from "react-router";
import { Heart } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import type { RetailProduct } from "@/entities/product";
import { useIsWishlisted, useWishlistStore } from "@/entities/wishlist";

/** Heart toggle that saves a product to the wishlist (guests too). */
export function WishlistButton({
  product,
  variantId = null,
  className,
  size = "md",
}: {
  product: RetailProduct;
  variantId?: string | null;
  className?: string;
  size?: "sm" | "md";
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const saved = useIsWishlisted(product.id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={
        saved
          ? t("card.wishlistRemove", { name: product.title })
          : t("card.wishlistAdd", { name: product.title })
      }
      onClick={() => {
        const added = useWishlistStore
          .getState()
          .toggle({ productId: product.id, variantId, priceAtAdd: product.price });
        if (added) {
          track("add_to_wishlist", { productId: product.id });
          toast.success(t("card.wishlistAdded"), {
            description: product.title,
            action: { label: t("card.viewWishlist"), onClick: () => void navigate("/wishlist") },
          });
        } else toast.info(t("card.wishlistRemoved"), { description: product.title });
      }}
      className={cn(
        "grid cursor-pointer place-items-center rounded-full bg-surface/90 text-fg-muted shadow-card ring-1 ring-border backdrop-blur transition-[color,transform] duration-200 hover:scale-110 hover:text-danger active:scale-95",
        size === "sm" ? "size-8" : "size-10",
        saved && "text-danger",
        className
      )}
    >
      <Heart
        className={cn(size === "sm" ? "size-4" : "size-5", saved && "animate-pop fill-current")}
        aria-hidden="true"
      />
    </button>
  );
}
