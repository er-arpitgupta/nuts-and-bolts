import { Link } from "react-router";
import { ArrowRight, Gift, ShoppingBag, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, EmptyState, QuantityStepper, buttonVariants } from "@nb/ui";
import { ProductImage, productPath, useColorLabel, variantLabel } from "@/entities/product";
import { FreeShippingBar } from "@/features/cart-pricing/FreeShippingBar";
import { LinePrice } from "@/features/cart-pricing/LinePrice";
import { TotalsList } from "@/features/cart-pricing/TotalsList";
import { useCartLineActions } from "@/features/cart-pricing/useCartLineActions";
import { useCartPricing } from "@/features/cart-pricing/useCartPricing";

/**
 * Content of the mini cart (loaded when the drawer first opens, or once the page is idle): the
 * lines with quick quantity changes, free gifts, the free-delivery progress and the totals.
 */

export function CartDrawerBody({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const colorLabel = useColorLabel();
  const { items, priced, isEmpty, progress } = useCartPricing();
  const actions = useCartLineActions();

  if (isEmpty)
    return (
      <div className="p-5">
        <EmptyState
          compact
          icon={<ShoppingBag />}
          title={t("cart.emptyTitle")}
          description={t("cart.emptyBody")}
          action={
            <Link to="/products" onClick={onClose} className={buttonVariants({})}>
              {t("cart.startShopping")}
            </Link>
          }
        />
      </div>
    );

  return (
    <>
      {progress && (
        <FreeShippingBar
          progress={progress}
          className="border-b border-border bg-surface-2/60 px-5 py-3"
        />
      )}
      <ul className="flex flex-col divide-y divide-border" aria-label={t("cart.itemsLabel")}>
        {items.map((item) => (
          <li key={item.line.key} className="flex animate-fade-in gap-3 px-5 py-4">
            <Link
              to={productPath(item.product)}
              onClick={onClose}
              className="w-16 shrink-0"
              tabIndex={-1}
              aria-hidden="true"
            >
              <ProductImage product={item.product} />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-start justify-between gap-2">
                <Link
                  to={productPath(item.product)}
                  onClick={onClose}
                  className="line-clamp-2 text-sm font-medium text-fg hover:text-primary"
                >
                  {item.product.title}
                </Link>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-me-1.5 -mt-1"
                  aria-label={t("cart.removeNamed", { name: item.product.title })}
                  onClick={() => actions.remove(item)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
              {item.variant && (
                <p className="text-xs text-fg-subtle">{variantLabel(item.variant, colorLabel)}</p>
              )}
              {item.line.subscription && (
                <p className="text-xs font-medium text-info">
                  {t(`cart.subscription.${item.line.subscription}`)}
                </p>
              )}
              {item.available ? (
                <div className="mt-1 flex items-center justify-between gap-2">
                  <QuantityStepper
                    value={item.line.quantity}
                    min={1}
                    max={Math.max(item.maxQuantity, 1)}
                    size="sm"
                    label={t("cart.quantityFor", { name: item.product.title })}
                    onChange={(quantity) => actions.setQuantity(item, quantity)}
                  />
                  <LinePrice
                    amount={item.lineTotal}
                    compareAt={
                      item.compareAtPrice ? item.compareAtPrice * item.line.quantity : null
                    }
                    className="text-sm"
                  />
                </div>
              ) : (
                <Badge tone="danger" className="mt-1">
                  {t("cart.line.soldOut")}
                </Badge>
              )}
            </div>
          </li>
        ))}
        {priced.gifts.map((gift) => (
          <li
            key={`gift-${gift.id}`}
            className="flex animate-fade-up gap-3 bg-accent-soft/40 px-5 py-4"
          >
            <div className="w-16 shrink-0">
              <ProductImage product={gift} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-medium text-fg">{gift.title}</p>
              <p className="mt-1 flex items-center justify-between gap-2">
                <Badge tone="accent">
                  <Gift aria-hidden="true" />
                  {t("cart.line.gift")}
                </Badge>
                <span className="text-sm font-semibold text-success">
                  {t("cart.line.freePrice")}
                </span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function CartDrawerFooter({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const pricing = useCartPricing();
  const canCheckout = pricing.priced.available.length > 0;

  return (
    <div className="flex w-full flex-col gap-3">
      <TotalsList
        totals={pricing.totalsFor()}
        savings={pricing.priced.savings}
        className="gap-1.5"
      />
      <div className="grid grid-cols-2 gap-2">
        <Link to="/cart" onClick={onClose} className={buttonVariants({ variant: "secondary" })}>
          {t("cart.viewCart")}
        </Link>
        {canCheckout ? (
          <Link to="/checkout" onClick={onClose} className={buttonVariants({})}>
            {t("cart.checkout")}
            <ArrowRight className="flip-rtl" aria-hidden="true" />
          </Link>
        ) : (
          <Button disabled title={t("cart.checkoutUnavailable")}>
            {t("cart.checkout")}
          </Button>
        )}
      </div>
    </div>
  );
}
