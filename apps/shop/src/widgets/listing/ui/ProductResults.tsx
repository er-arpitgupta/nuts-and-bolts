import type { Ref } from "react";
import { cn } from "@nb/platform/lib/cn";
import type { CatalogView } from "@nb/platform/preferences/store";
import type { RetailProduct } from "@/entities/product";
import { ProductCard, ProductCardSkeleton } from "@/widgets/product-card/ProductCard";

const LAYOUT_CLASS: Record<CatalogView, string> = {
  grid: "grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]",
  list: "flex flex-col gap-3",
};

/** Product cards of the listing (the first row loads eagerly, images morph into the product page). */
export function ProductResults({
  products,
  layout,
  rankOf,
  listRef,
}: {
  products: readonly RetailProduct[];
  layout: CatalogView;
  /** Best-seller position shown on the card. */
  rankOf?: (productId: number) => number | undefined;
  listRef?: Ref<HTMLUListElement>;
}) {
  return (
    <ul ref={listRef} className={LAYOUT_CLASS[layout]}>
      {products.map((product, index) => (
        <li key={product.id} className="min-w-0">
          <ProductCard
            product={product}
            layout={layout}
            morph
            priority={index < 4}
            rank={rankOf?.(product.id)}
            className="h-full"
          />
        </li>
      ))}
    </ul>
  );
}

export function ProductResultsSkeleton({
  layout,
  count = 8,
}: {
  layout: CatalogView;
  count?: number;
}) {
  return (
    <ul className={cn(LAYOUT_CLASS[layout])} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <ProductCardSkeleton layout={layout} />
        </li>
      ))}
    </ul>
  );
}

export function FiltersSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      {Array.from({ length: 5 }, (_, section) => (
        <div key={section} className="flex flex-col gap-2.5">
          <div className="skeleton h-4 w-24" />
          {Array.from({ length: 4 }, (_, row) => (
            <div key={row} className="skeleton h-3.5 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
