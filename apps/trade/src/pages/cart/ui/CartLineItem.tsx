import { Link } from "react-router";
import { Lock, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, Money, QuantityStepper } from "@nb/ui";
import type { CartItem } from "@/entities/cart";
import {
  MAX_LINE_QTY,
  ProductImage,
  nextTier,
  normalizeQuantity,
  productPath,
  tierFor,
} from "@/entities/product";

/** One cart line: product, tier/quoted unit price, quantity (MOQ/pack aware), line total, remove. */
export function CartLineItem({
  item,
  onQuantityChange,
  onRemove,
}: {
  item: CartItem;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}) {
  const { t, formatMoney, formatPercent } = useI18n();
  const { product, quantity, unitPrice, lineTotal, savings, backordered, quote } = item;
  const tier = tierFor(product, quantity);
  const upsell = quote ? null : nextTier(product, quantity);
  const href = productPath(product);

  return (
    <li className="relative flex animate-fade-in gap-3 p-4 sm:gap-4 sm:p-5">
      <Link to={href} tabIndex={-1} aria-hidden="true" className="w-16 shrink-0 sm:w-24">
        <ProductImage product={product} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:gap-6">
        <div className="min-w-0 flex-1 pe-9 md:pe-0">
          <Link to={href} className="line-clamp-2 font-medium text-fg hover:text-primary">
            {product.title}
          </Link>
          <p className="mt-0.5 font-mono text-xs text-fg-subtle">{product.sku}</p>
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="font-medium text-fg">
              {t("cart.perUnit", { price: formatMoney(unitPrice) })}
            </span>
            {unitPrice < product.price && (
              <span className="text-xs text-fg-subtle line-through">
                {t("cart.listPrice", { price: formatMoney(product.price) })}
              </span>
            )}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {quote && (
              <Badge tone="primary">{t("cart.quoted", { quote: quote.quoteNumber })}</Badge>
            )}
            {!quote && tier.discountPercent > 0 && (
              <Badge tone="success">
                {t("cart.tierApplied", { percent: formatPercent(tier.discountPercent / 100) })}
              </Badge>
            )}
            {backordered > 0 && (
              <Badge tone="warning">{t("cart.backordered", { count: backordered })}</Badge>
            )}
          </div>
          {backordered > 0 && (
            <p className="mt-1.5 text-xs text-fg-subtle">{t("cart.backorderedHint")}</p>
          )}
          {upsell && upsell.unitsToGo + quantity <= MAX_LINE_QTY && (
            <button
              type="button"
              onClick={() => onQuantityChange(upsell.tier.minQty)}
              className="mt-1.5 cursor-pointer text-start text-xs font-medium text-primary hover:underline"
            >
              {t("product.nextTier", {
                count: upsell.unitsToGo,
                price: formatMoney(upsell.tier.unitPrice),
              })}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 md:flex-nowrap md:items-start md:justify-end md:gap-4">
          {quote ? (
            <span
              className="inline-flex h-10 items-center gap-1.5 text-sm text-fg-muted"
              title={t("cart.quotedLocked")}
            >
              <Lock className="size-3.5" aria-hidden="true" />
              {t("common.units", { count: quantity })}
              <span className="sr-only">{t("cart.quotedLocked")}</span>
            </span>
          ) : (
            <QuantityStepper
              value={quantity}
              min={product.moq}
              step={product.packSize}
              max={MAX_LINE_QTY}
              normalize={(raw) => normalizeQuantity(product, raw)}
              onChange={onQuantityChange}
              label={t("common.quantityFor", { name: product.title })}
            />
          )}
          <div className="min-w-24 text-end">
            <span className="sr-only">{t("cart.lineTotal")}</span>
            <Money value={lineTotal} className="block leading-10 font-semibold text-fg" />
            {savings > 0 && (
              <span className="block text-xs text-success">
                {t("cart.youSave", { amount: formatMoney(savings) })}
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            aria-label={t("cart.remove", { name: product.title })}
            className="absolute end-2 top-2 md:static"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  );
}
