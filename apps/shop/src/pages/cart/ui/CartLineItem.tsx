import { useId } from "react";
import { Link } from "react-router";
import { Bookmark, Repeat, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Badge, Button, Checkbox, QuantityStepper } from "@nb/ui";
import { track } from "@/entities/analytics";
import {
  GIFT_WRAP_FEE,
  SUBSCRIBE_DISCOUNT_PERCENT,
  cartActions,
  subscriptionSaving,
  type CartItem,
} from "@/entities/cart";
import { ProductImage, productPath, useColorLabel, variantLabel } from "@/entities/product";
import type { Promotion } from "@/entities/promotion";
import { LinePrice } from "@/features/cart-pricing/LinePrice";
import { useCartLineActions } from "@/features/cart-pricing/useCartLineActions";

/** Stock shown as "Only 3 left" at or below this. */
const LOW_STOCK = 5;

export function CartLineItem({
  item,
  promotions,
  now,
}: {
  item: CartItem;
  promotions: readonly Promotion[];
  now: number;
}) {
  const { t, formatMoney, formatDate, formatPercent } = useI18n();
  const colorLabel = useColorLabel();
  const actions = useCartLineActions();
  const { product, line } = item;
  const titleId = useId();
  const saving = subscriptionSaving(item, promotions, now);
  const path = productPath(product);

  return (
    <li className={cn("flex animate-fade-in gap-4 py-5", !item.available && "opacity-90")}>
      <Link to={path} className="w-20 shrink-0 sm:w-28" tabIndex={-1} aria-hidden="true">
        <ProductImage product={product} className={cn(!item.available && "grayscale")} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-col gap-x-4 gap-y-1 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            {product.brand && <p className="text-xs text-fg-subtle">{product.brand}</p>}
            <Link
              id={titleId}
              to={path}
              className="line-clamp-2 font-medium text-fg hover:text-primary hover:underline"
            >
              {product.title}
            </Link>
            {item.variant && (
              <p className="text-sm text-fg-muted">{variantLabel(item.variant, colorLabel)}</p>
            )}
          </div>
          <div className="flex flex-col sm:items-end">
            <LinePrice
              amount={item.lineTotal}
              compareAt={item.compareAtPrice ? item.compareAtPrice * line.quantity : null}
            />
            {line.quantity > 1 && (
              <span className="text-xs text-fg-subtle tabular-nums">
                {t("cart.line.each", { price: formatMoney(item.unitPrice) })}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {!item.available && <Badge tone="danger">{t("cart.line.soldOut")}</Badge>}
          {item.available && item.maxQuantity <= LOW_STOCK && !product.preorderDate && (
            <Badge tone="warning">{t("cart.line.lowStock", { count: item.maxQuantity })}</Badge>
          )}
          {product.preorderDate && (
            <Badge tone="primary">
              {t("cart.line.preorder", { date: formatDate(product.preorderDate) })}
            </Badge>
          )}
          {line.subscription && (
            <Badge tone="info">
              <Repeat aria-hidden="true" />
              {t("cart.line.subscription", {
                interval: t(`cart.subscription.${line.subscription}`),
              })}
            </Badge>
          )}
        </div>
        {line.subscription && saving > 0 && (
          <p className="text-xs font-medium text-success">
            {t("cart.line.subscriptionSaving", {
              percent: formatPercent(SUBSCRIBE_DISCOUNT_PERCENT / 100),
              amount: formatMoney(saving),
            })}
          </p>
        )}
        {!item.available && <p className="text-sm text-fg-muted">{t("cart.line.soldOutHint")}</p>}

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-3">
          {item.available && (
            <QuantityStepper
              value={line.quantity}
              min={1}
              max={Math.max(item.maxQuantity, 1)}
              label={t("cart.quantityFor", { name: product.title })}
              onChange={(quantity) => actions.setQuantity(item, quantity)}
            />
          )}
          {item.available && line.quantity >= item.maxQuantity && (
            <span className="text-xs text-fg-subtle">
              {t("card.maxReached", { count: item.maxQuantity })}
            </span>
          )}
          <div className="ms-auto flex flex-wrap items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              icon={<Bookmark aria-hidden="true" />}
              onClick={() => {
                cartActions.saveForLater(line.key);
                track("remove_from_cart", {
                  productId: product.id,
                  quantity: line.quantity,
                  source: "save_for_later",
                });
              }}
              aria-label={t("cart.line.saveForLaterNamed", { name: product.title })}
            >
              <span className="hidden sm:inline">{t("cart.line.saveForLater")}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 aria-hidden="true" />}
              onClick={() => actions.remove(item)}
              aria-label={t("cart.removeNamed", { name: product.title })}
              className="hover:text-danger"
            >
              <span className="hidden sm:inline">{t("cart.line.remove")}</span>
            </Button>
          </div>
        </div>
        {item.available && (
          <Checkbox
            checked={line.giftWrap}
            onChange={() => cartActions.toggleGiftWrap(line.key)}
            label={t("cart.line.giftWrap", { price: formatMoney(GIFT_WRAP_FEE) })}
            aria-describedby={titleId}
          />
        )}
      </div>
    </li>
  );
}
