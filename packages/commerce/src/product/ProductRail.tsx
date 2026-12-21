import { useId, type ReactNode } from "react";
import { SectionHeader } from "@nb/ui";
import { ProductCardSkeleton } from "./ProductCardFrame";
import type { BaseProduct } from "./types";

const LIST_CLASS =
  "scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 xl:grid-cols-4";
// Phones scroll through every product; the grid shows 4 (2×2), 3 (lg) or 4 (xl) cards.
const ITEM_CLASS =
  "w-[min(17rem,78vw)] shrink-0 snap-start sm:w-auto sm:nth-[n+5]:hidden lg:max-xl:nth-4:hidden";

/**
 * A titled row of product cards: a snap-scrolling strip on phones (every product) and a grid from
 * `sm` up showing one or two rows. `renderCard` draws the channel's card.
 */
export function ProductRail<P extends BaseProduct>({
  title,
  description,
  action,
  products,
  renderCard,
  loading = false,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  products: readonly P[];
  renderCard: (product: P) => ReactNode;
  loading?: boolean;
  className?: string;
}) {
  const id = useId();
  if (!loading && !products.length) return null;

  return (
    <section aria-labelledby={id} className={className}>
      <SectionHeader id={id} title={title} description={description} action={action} />
      {loading ? (
        <ul className={LIST_CLASS} aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <li key={index} className={ITEM_CLASS}>
              <ProductCardSkeleton />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={LIST_CLASS}>
          {products.map((product) => (
            <li key={product.id} className={ITEM_CLASS}>
              {renderCard(product)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
