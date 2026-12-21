import type { ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@nb/platform/lib/cn";
import { useCategoryLabel } from "./hooks";
import { productPath } from "./normalize";
import { ProductImage } from "./ProductParts";
import type { BaseProduct } from "./types";

export type ProductCardLayout = "grid" | "list";

/**
 * Product tile layout shared by the storefronts; each channel fills the slots (Trade: MOQ chips,
 * tier price, add-to-cart stepper; Shop: rating, sale price, swatches). `grid` is a vertical card;
 * `list` is a horizontal row with more detail (phones always use it). The title link covers the
 * whole card; `imageAction`, `price` and `actions` stay clickable above it. With `morph`, the image
 * animates into the product page (View Transitions API).
 */
export function ProductCardFrame({
  product,
  layout = "grid",
  priority = false,
  morph = false,
  href = productPath(product),
  badge,
  imageAction,
  meta,
  details,
  listDetails,
  price,
  actions,
  className,
}: {
  product: BaseProduct;
  layout?: ProductCardLayout;
  priority?: boolean;
  morph?: boolean;
  href?: string;
  /** Over the image, at the start (e.g. "Save 15%", "New"). */
  badge?: ReactNode;
  /** Over the image, at the end, grid only (e.g. the favourite button). */
  imageAction?: ReactNode;
  /** Line under the title (brand, SKU…). */
  meta?: ReactNode;
  /** Ratings, chips… */
  details?: ReactNode;
  /** Extra detail shown in the list layout only (description, lead time…). */
  listDetails?: ReactNode;
  price?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const categoryLabel = useCategoryLabel();
  const title = (
    <h3 className="text-sm leading-5 font-medium text-fg">
      <Link
        to={href}
        viewTransition
        className="line-clamp-2 rounded after:absolute after:inset-0 after:z-0 after:content-[''] hover:text-primary focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
      >
        {product.title}
      </Link>
    </h3>
  );
  const eyebrow = (
    <p className="text-xs font-medium text-primary">{categoryLabel(product.category)}</p>
  );

  if (layout === "list") {
    return (
      <article
        className={cn(
          "group relative flex animate-fade-up gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card transition-[box-shadow,border-color] duration-200 hover:border-border-strong hover:shadow-raised sm:gap-5 sm:p-4",
          className
        )}
      >
        <div className="relative w-24 shrink-0 sm:w-36">
          <ProductImage product={product} priority={priority} morph={morph} />
          {badge && <div className="absolute start-1.5 top-1.5 hidden sm:flex">{badge}</div>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {eyebrow}
            {title}
            {meta}
            {details}
            {listDetails}
          </div>
          {(price || actions) && (
            <div className="relative z-10 flex flex-col gap-2 sm:w-56 sm:shrink-0 sm:items-stretch">
              {price}
              {actions}
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group relative flex animate-fade-up flex-col rounded-2xl border border-border bg-surface p-3 shadow-card transition-[box-shadow,transform,border-color] duration-300 ease-(--ease-out-expo) hover:-translate-y-1 hover:border-border-strong hover:shadow-raised",
        className
      )}
    >
      <div className="relative">
        <ProductImage
          product={product}
          priority={priority}
          morph={morph}
          className="transition-transform duration-500 group-hover:scale-[1.02]"
        />
        {badge && <div className="absolute start-2 top-2 flex">{badge}</div>}
        {imageAction && <div className="absolute end-2 top-2 z-10">{imageAction}</div>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-1 pt-3">
        {eyebrow}
        {title}
        {meta}
        {details}
        <div className="mt-auto flex flex-col gap-2.5 pt-3">
          {price}
          {actions && <div className="relative z-10 flex flex-col gap-2">{actions}</div>}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ layout = "grid" }: { layout?: ProductCardLayout }) {
  if (layout === "list") {
    return (
      <div
        className="flex gap-4 rounded-2xl border border-border bg-surface p-4"
        aria-hidden="true"
      >
        <div className="skeleton aspect-square w-24 shrink-0 rounded-xl sm:w-36" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="skeleton h-3 w-24" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-3 w-1/2" />
          <div className="skeleton mt-auto h-8 w-40" />
        </div>
      </div>
    );
  }
  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3"
      aria-hidden="true"
    >
      <div className="skeleton aspect-square rounded-xl" />
      <div className="skeleton h-3 w-20" />
      <div className="skeleton h-4 w-full" />
      <div className="skeleton h-4 w-2/3" />
      <div className="skeleton mt-2 h-8 w-full" />
    </div>
  );
}
