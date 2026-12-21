import { productPath } from "@/entities/product";

/** schema.org structured data for listing pages (pure, unit-tested). */

/** ItemList node of the products on the page (positions continue across pages). */
export function itemListNode(
  products: ReadonlyArray<{ id: number; slug: string; title: string }>,
  { origin, name, offset = 0 }: { origin: string; name: string; offset?: number }
) {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: offset + index + 1,
      url: `${origin}${productPath(product)}`,
      name: product.title,
    })),
  };
}

/** BreadcrumbList node; crumbs with a path link to `origin + path`. */
export function breadcrumbNode(
  crumbs: ReadonlyArray<{ name: string; path?: string }>,
  origin: string
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      ...(crumb.path ? { item: `${origin}${crumb.path}` } : {}),
    })),
  };
}

/** One JSON-LD document holding several schema.org nodes. */
export const jsonLdGraph = (...nodes: Array<Record<string, unknown>>) => ({
  "@context": "https://schema.org",
  "@graph": nodes,
});
