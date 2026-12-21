import { useI18n } from "@nb/platform/i18n";
import { Badge, Rating } from "@nb/ui";
import { CompareToggle } from "@nb/commerce/compare";
import { ProductCardFrame, type ProductCardLayout } from "@nb/commerce/product";
import { ColorDots, ProductBadges, ProductPrice, type RetailProduct } from "@/entities/product";
import { combinedRating, publishedReviews, useReviewStore } from "@/entities/review";
import { QuickAddButton } from "@/features/add-to-cart/QuickAddButton";
import { QuickViewButton } from "@/features/quick-view/QuickViewButton";
import { WishlistButton } from "@/features/wishlist/WishlistButton";

export { ProductCardSkeleton } from "@nb/commerce/product";

/** Catalogue rating combined with the product's published customer reviews. */
function useCardRating(product: RetailProduct) {
  const reviews = useReviewStore((state) => state.reviews);
  return combinedRating(product, publishedReviews(reviews, product.id));
}

/**
 * Shop product tile: merchandising badges, wishlist heart and quick view over the image, rating,
 * colour dots, sale price and a quick add button ("Choose options" opens the quick view for
 * products with colours, sizes or an age check). `grid` is a vertical card; `list` (always used
 * on phones) is a row with a "Quick view" button. `rank` shows a best-seller position.
 */
export function ProductCard({
  product,
  layout = "grid",
  priority = false,
  morph = false,
  showActions = true,
  rank,
  className,
}: {
  product: RetailProduct;
  layout?: ProductCardLayout;
  priority?: boolean;
  morph?: boolean;
  showActions?: boolean;
  rank?: number;
  className?: string;
}) {
  const { t } = useI18n();
  const list = layout === "list";
  const rating = useCardRating(product);
  const needsChoice = product.variants.length > 0 || product.ageRestricted;
  const rankBadge = rank ? (
    <Badge tone="accent" className="font-semibold">
      {t("collections.rank", { rank })}
    </Badge>
  ) : null;

  return (
    <ProductCardFrame
      product={product}
      layout={layout}
      priority={priority}
      morph={morph}
      className={className}
      badge={
        <span className="flex flex-col items-start gap-1">
          {!list && rankBadge}
          <ProductBadges product={product} max={list ? 1 : 2} />
        </span>
      }
      imageAction={
        showActions && (
          <span className="flex flex-col items-center gap-2">
            <WishlistButton product={product} size="sm" />
            <QuickViewButton product={product} />
          </span>
        )
      }
      meta={
        list && rankBadge ? (
          <p className="flex min-w-0 items-center gap-2 text-xs text-fg-subtle">
            {rankBadge}
            {product.brand && <span className="truncate">{product.brand}</span>}
          </p>
        ) : product.brand ? (
          <p className="truncate text-xs text-fg-subtle">{product.brand}</p>
        ) : null
      }
      details={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Rating value={rating.rating} count={rating.count} />
          <ColorDots colors={product.colors} />
        </div>
      }
      listDetails={
        list && (
          <>
            <p className="hidden text-sm text-fg-muted md:line-clamp-2">{product.description}</p>
            {product.freeReturns && (
              <p className="hidden text-xs font-medium text-success sm:block">
                {t("card.freeReturns")}
              </p>
            )}
          </>
        )
      }
      price={<ProductPrice product={product} />}
      actions={
        showActions && (
          <>
            {needsChoice ? (
              <QuickViewButton product={product} appearance="choose" />
            ) : (
              <QuickAddButton product={product} />
            )}
            {list ? (
              <div className="flex items-center justify-between gap-2">
                <CompareToggle product={product} />
                <span className="flex items-center gap-2">
                  <QuickViewButton product={product} className="opacity-100 shadow-none" />
                  <WishlistButton product={product} size="sm" className="shadow-none" />
                </span>
              </div>
            ) : (
              <CompareToggle product={product} />
            )}
          </>
        )
      }
    />
  );
}
