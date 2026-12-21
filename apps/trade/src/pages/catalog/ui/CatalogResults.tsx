import { cn } from "@nb/platform/lib/cn";
import type { Product } from "@/entities/product";
import {
  ProductCard,
  ProductCardSkeleton,
  type ProductCardLayout,
} from "@/widgets/product-card/ProductCard";

const LAYOUT_CLASS: Record<ProductCardLayout, string> = {
  // Cards need ~17rem for the quantity stepper and "Add to cart" side by side, so the column count
  // follows the space left next to the filters (2 on large screens, 3 from xl).
  grid: "grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(16.75rem,1fr))]",
  list: "flex flex-col gap-3",
};

/** Product cards for the current page (the first row loads eagerly, images morph into the PDP). */
export function CatalogResults({
  products,
  layout,
}: {
  products: Product[];
  layout: ProductCardLayout;
}) {
  return (
    <ul className={LAYOUT_CLASS[layout]}>
      {products.map((product, index) => (
        <li key={product.id} className="min-w-0">
          <ProductCard
            product={product}
            layout={layout}
            morph
            priority={index < 4}
            className="h-full"
          />
        </li>
      ))}
    </ul>
  );
}

export function CatalogResultsSkeleton({
  layout,
  count = 8,
}: {
  layout: ProductCardLayout;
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
      {Array.from({ length: 4 }, (_, section) => (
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
