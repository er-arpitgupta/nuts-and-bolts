import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Badge, Img } from "@nb/ui";
import { productTransitionName } from "./hooks";
import type { BaseProduct } from "./types";

export function ProductImage({
  product,
  className,
  priority = false,
  morph = false,
  src,
  placeholderSrc,
  onLoad,
  onError,
}: {
  product: Pick<BaseProduct, "id" | "title" | "thumbnail">;
  className?: string;
  priority?: boolean;
  /** Give the image a view-transition-name so it morphs into the detail page. */
  morph?: boolean;
  src?: string;
  /** Low-res image already in the browser, shown until `src` has loaded. */
  placeholderSrc?: string;
  onLoad?: () => void;
  onError?: () => void;
}) {
  return (
    <Img
      src={src ?? product.thumbnail}
      placeholderSrc={placeholderSrc}
      alt={product.title}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      onLoad={onLoad}
      onError={onError}
      transitionName={morph ? productTransitionName(product.id) : undefined}
      className={cn("aspect-square rounded-xl bg-surface-2", className)}
      imgClassName="mix-blend-multiply dark:mix-blend-normal"
    />
  );
}

const AVAILABILITY_TONE = {
  in_stock: "success",
  low_stock: "warning",
  out_of_stock: "neutral",
} as const;

export function StockBadge({
  product,
  showCount = false,
}: {
  product: Pick<BaseProduct, "availability" | "stock">;
  showCount?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Badge tone={AVAILABILITY_TONE[product.availability]} dot>
      {t(`catalog.availability.${product.availability}`)}
      {showCount && product.stock > 0 && <span className="font-normal">· {product.stock}</span>}
    </Badge>
  );
}
