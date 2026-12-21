import type { CartItem } from "@/entities/cart";
import type { RetailProduct } from "@/entities/product";

/**
 * "You might also like": in-stock products from the cart's categories that aren't in the cart,
 * most popular first, topped up with other best sellers.
 */
export function upsellProducts(
  products: readonly RetailProduct[],
  items: readonly Pick<CartItem, "product">[],
  limit = 8
): RetailProduct[] {
  const inCart = new Set(items.map((item) => item.product.id));
  const categories = new Set(items.map((item) => item.product.category));
  const candidates = products.filter(
    (product) => !inCart.has(product.id) && product.stock > 0 && !product.ageRestricted
  );
  const byPopularity = (a: RetailProduct, b: RetailProduct) => b.popularity - a.popularity;
  const related = candidates
    .filter((product) => categories.has(product.category))
    .sort(byPopularity);
  const others = candidates
    .filter((product) => !categories.has(product.category))
    .sort(byPopularity);
  return [...related, ...others].slice(0, limit);
}
