import { Clock, Package } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge } from "@nb/ui";
import { ProductCardFrame, type ProductCardLayout } from "@nb/commerce/product";
import { CompareToggle } from "@nb/commerce/compare";
import { ProductPrice, StockBadge, useProductText, type Product } from "@/entities/product";
import { AddToCart } from "@/features/add-to-cart/AddToCart";
import { SaveToListButton } from "@/features/lists/AddToListDialog";

export { ProductCardSkeleton, type ProductCardLayout } from "@nb/commerce/product";

/** Trade product tile: MOQ / pack chips, volume-tier badge, tier price and the quantity stepper. */
export function ProductCard({
  product,
  layout = "grid",
  priority = false,
  morph = false,
  showActions = true,
  className,
}: {
  product: Product;
  layout?: ProductCardLayout;
  priority?: boolean;
  morph?: boolean;
  showActions?: boolean;
  className?: string;
}) {
  const { t, formatPercent } = useI18n();
  const text = useProductText();
  const volumeDiscount = product.tiers.at(-1)?.discountPercent ?? 0;
  const list = layout === "list";

  const chips = (
    <div className="flex flex-wrap gap-1.5">
      <StockBadge product={product} />
      <Badge tone="neutral" title={t("product.moqLong", { count: product.moq })}>
        {t("product.moq", { count: product.moq })}
      </Badge>
      {product.packSize > 1 && (
        <Badge tone="neutral">
          <Package aria-hidden="true" />×{product.packSize}
        </Badge>
      )}
    </div>
  );

  return (
    <ProductCardFrame
      product={product}
      layout={layout}
      priority={priority}
      morph={morph}
      className={className}
      badge={
        volumeDiscount > 0 && (
          <Badge tone="accent" className="w-auto whitespace-normal">
            {t("product.volumeBadge", { percent: formatPercent(volumeDiscount / 100) })}
          </Badge>
        )
      }
      imageAction={showActions && <SaveToListButton product={product} />}
      meta={
        <p className="truncate text-xs text-fg-subtle">
          {product.brand ? `${product.brand} · ` : ""}
          <span className="font-mono">{product.sku}</span>
        </p>
      }
      details={
        list ? (
          <p className="hidden text-sm text-fg-muted md:line-clamp-2">{product.description}</p>
        ) : (
          <div className="mt-1">{chips}</div>
        )
      }
      listDetails={
        list && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {chips}
            <span className="hidden items-center gap-1 text-xs text-fg-subtle lg:inline-flex">
              <Clock className="size-3.5" aria-hidden="true" />
              {text.leadTime(product.leadTime)}
            </span>
          </div>
        )
      }
      price={<ProductPrice product={product} />}
      actions={
        showActions &&
        (list ? (
          <>
            <AddToCart product={product} variant="compact" />
            <div className="flex items-center justify-between gap-2">
              <CompareToggle product={product} />
              <SaveToListButton product={product} size="sm" className="shadow-none" />
            </div>
          </>
        ) : (
          <>
            <AddToCart product={product} variant="compact" />
            <CompareToggle product={product} />
          </>
        ))
      }
    />
  );
}
