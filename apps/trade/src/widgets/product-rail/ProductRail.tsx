import type { ComponentProps } from "react";
import { ProductRail as BaseRail } from "@nb/commerce/product";
import type { Product } from "@/entities/product";
import { ProductCard } from "@/widgets/product-card/ProductCard";

/** Rail of trade product cards; `morph` gives the images a view-transition name. */
export function ProductRail({
  morph = false,
  ...props
}: Omit<ComponentProps<typeof BaseRail<Product>>, "renderCard"> & { morph?: boolean }) {
  return (
    <BaseRail
      {...props}
      renderCard={(product) => <ProductCard product={product} morph={morph} className="h-full" />}
    />
  );
}
