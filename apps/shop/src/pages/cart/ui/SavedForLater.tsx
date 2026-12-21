import { Link } from "react-router";
import { ShoppingCart, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, toast } from "@nb/ui";
import { cartActions, type CartItem } from "@/entities/cart";
import { ProductImage, productPath, useColorLabel, variantLabel } from "@/entities/product";
import { LinePrice } from "@/features/cart-pricing/LinePrice";

/** Lines the customer put aside: move them back to the cart or remove them. */
export function SavedForLater({ items }: { items: readonly CartItem[] }) {
  const { t } = useI18n();
  const colorLabel = useColorLabel();
  if (!items.length) return null;
  return (
    <section aria-labelledby="saved-title" className="mt-10">
      <h2 id="saved-title" className="mb-3 text-lg font-semibold text-fg">
        {t("cart.saved.title", { count: items.length })}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item.line.key}
            className="flex animate-fade-up gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card"
          >
            <Link
              to={productPath(item.product)}
              className="w-20 shrink-0"
              tabIndex={-1}
              aria-hidden="true"
            >
              <ProductImage product={item.product} />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link
                to={productPath(item.product)}
                className="line-clamp-2 text-sm font-medium text-fg hover:text-primary"
              >
                {item.product.title}
              </Link>
              {item.variant && (
                <p className="text-xs text-fg-subtle">{variantLabel(item.variant, colorLabel)}</p>
              )}
              <LinePrice
                amount={item.unitPrice}
                compareAt={item.compareAtPrice}
                className="text-sm"
              />
              <div className="mt-auto flex flex-wrap items-center gap-1 pt-1">
                {item.available ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<ShoppingCart aria-hidden="true" />}
                    onClick={() => {
                      cartActions.moveToCart(item.line.key, item.product);
                      toast.success(t("cart.movedToCart"), { description: item.product.title });
                    }}
                    aria-label={t("cart.saved.moveNamed", { name: item.product.title })}
                  >
                    {t("cart.saved.moveToCart")}
                  </Button>
                ) : (
                  <Badge tone="danger">{t("cart.line.soldOut")}</Badge>
                )}
                <Button
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => cartActions.removeSaved(item.line.key)}
                  aria-label={t("cart.saved.removeNamed", { name: item.product.title })}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
