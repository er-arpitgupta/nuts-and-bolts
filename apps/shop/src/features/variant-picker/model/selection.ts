import { findVariant, type ProductVariant, type RetailProduct } from "@/entities/product";

/** Colour and size choice of a product (pure, unit-tested). */

export interface Selection {
  color: string | null;
  size: string | null;
}

export type OptionKind = "color" | "size";

type WithOptions = Pick<RetailProduct, "colors" | "sizes" | "variants">;

export const needsColor = (product: Pick<RetailProduct, "colors">) => product.colors.length > 0;
export const needsSize = (product: Pick<RetailProduct, "sizes">) => product.sizes.length > 0;

/** The options still to choose before the product can go in the cart. */
export function missingOptions(product: WithOptions, selection: Selection): OptionKind[] {
  const missing: OptionKind[] = [];
  if (needsColor(product) && !product.colors.some((color) => color.id === selection.color))
    missing.push("color");
  if (needsSize(product) && !product.sizes.includes(selection.size ?? "")) missing.push("size");
  return missing;
}

/** The variant of a complete choice; null while incomplete and for products without options. */
export function selectedVariant(product: WithOptions, selection: Selection): ProductVariant | null {
  if (!product.variants.length || missingOptions(product, selection).length) return null;
  return findVariant(
    product,
    needsColor(product) ? selection.color : null,
    needsSize(product) ? selection.size : null
  );
}

/** Units of a colour in stock: in the chosen size, or over every size. */
export const colorStock = (product: WithOptions, color: string, size: string | null) =>
  product.variants
    .filter((variant) => variant.color === color && (size === null || variant.size === size))
    .reduce((sum, variant) => sum + variant.stock, 0);

/** Units of a size in stock: in the chosen colour, or over every colour. */
export const sizeStock = (product: WithOptions, size: string, color: string | null) =>
  product.variants
    .filter((variant) => variant.size === size && (color === null || variant.color === color))
    .reduce((sum, variant) => sum + variant.stock, 0);

/** The choice a `?variant=` value stands for (null when it is not one of the product's variants). */
export function selectionFromVariant(
  product: WithOptions,
  variantId: string | null | undefined
): Selection | null {
  const variant = variantId ? product.variants.find((item) => item.id === variantId) : undefined;
  return variant ? { color: variant.color, size: variant.size } : null;
}

/**
 * The first choice on the product page: the variant in the URL, otherwise the first colour in
 * stock (or the first colour). Sizes are always chosen by the shopper.
 */
export function initialSelection(
  product: WithOptions,
  variantId: string | null | undefined
): Selection {
  const fromUrl = selectionFromVariant(product, variantId);
  if (fromUrl) return fromUrl;
  if (!needsColor(product)) return { color: null, size: null };
  const inStock = product.colors.find((color) => colorStock(product, color.id, null) > 0);
  return { color: (inStock ?? product.colors[0]!).id, size: null };
}
