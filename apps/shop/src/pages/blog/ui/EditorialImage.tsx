import { cn } from "@nb/platform/lib/cn";
import { Img } from "@nb/ui";
import { useCatalog } from "@/entities/product";

/**
 * Editorial photo taken from a product's gallery (the journal and lookbook have no photo shoot of
 * their own). Shows a placeholder while the catalogue loads.
 */
export function EditorialImage({
  productId,
  index = 0,
  alt,
  className,
  priority = false,
}: {
  productId: number;
  index?: number;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const { byId, isPending } = useCatalog();
  const product = byId.get(productId);
  const src = product
    ? (product.images[index] ?? product.images[0] ?? product.thumbnail)
    : undefined;
  if (!src)
    return (
      <div
        className={cn(
          "bg-linear-to-br from-primary-soft to-accent-soft",
          isPending && "skeleton",
          className
        )}
        aria-hidden="true"
      />
    );
  return (
    <Img
      src={src}
      placeholderSrc={product?.thumbnail}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className={cn("bg-surface-2", className)}
      imgClassName="object-contain mix-blend-multiply p-6 dark:mix-blend-normal"
    />
  );
}
