import type { Ref } from "react";
import { Link } from "react-router";
import { BadgeCheck, Lock, RotateCcw, ShieldCheck, Zap } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { QuantityStepper, Rating } from "@nb/ui";
import { CompareToggle } from "@nb/commerce/compare";
import {
  ProductPrice,
  productPath,
  stockFor,
  useProductText,
  type RetailProduct,
} from "@/entities/product";
import { BnplMessage } from "@/features/bnpl/BnplMessage";
import { CollectInStore } from "@/features/delivery-estimate/CollectInStore";
import { DeliveryEstimate } from "@/features/delivery-estimate/DeliveryEstimate";
import { Countdown } from "@/features/flash-sale/Countdown";
import { useFlashSaleName } from "@/features/flash-sale/useFlashSaleName";
import { PriceAlertButton } from "@/features/product-alerts/PriceAlertButton";
import { PurchaseActions } from "@/features/purchase/PurchaseActions";
import type { PurchaseForm } from "@/features/purchase/usePurchaseForm";
import { ShareButton } from "@/features/share/ShareButton";
import { VariantPicker } from "@/features/variant-picker/VariantPicker";
import { WishlistButton } from "@/features/wishlist/WishlistButton";
import { SubscribeOptions } from "./SubscribeOptions";

const LOW_STOCK = 5;

function StockLine({ product, form }: { product: RetailProduct; form: PurchaseForm }) {
  const { t, formatDate } = useI18n();
  if (product.preorderDate)
    return (
      <p className="text-sm font-medium text-info">
        {t("product.stock.preorder", { date: formatDate(product.preorderDate, "medium") })}
      </p>
    );
  const stock = stockFor(product, form.complete ? form.variantId : null);
  if (stock <= 0)
    return <p className="text-sm font-medium text-fg-muted">{t("product.stock.out_of_stock")}</p>;
  const low = stock < LOW_STOCK || (!form.variantId && product.availability === "low_stock");
  return (
    <p
      className={cn(
        "flex items-center gap-1.5 text-sm font-medium",
        low ? "text-warning" : "text-success"
      )}
    >
      <span className="size-2 rounded-full bg-current" aria-hidden="true" />
      {low ? t("product.stock.low", { count: stock }) : t("product.stock.in_stock")}
    </p>
  );
}

/**
 * Title block and buy box of the product page: price (with the flash-sale countdown), options,
 * subscribe & save, quantity, buy buttons, instalments, wishlist / price alert / compare / share,
 * delivery estimate, click & collect, returns and warranty.
 */
export function BuyBox({
  product,
  form,
  rating,
  onReadReviews,
  onOpenSizeGuide,
  actionsRef,
}: {
  product: RetailProduct;
  form: PurchaseForm;
  rating: { rating: number; count: number };
  onReadReviews: () => void;
  onOpenSizeGuide: () => void;
  /** The buy buttons (the sticky bar shows while they are off screen). */
  actionsRef: Ref<HTMLDivElement>;
}) {
  const { t } = useI18n();
  const text = useProductText();
  const flashName = useFlashSaleName();
  const flash = form.live.flash;
  const buyable = form.state !== "soldOut" && form.state !== "underage";
  const total = form.unitPrice * form.quantity;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div>
        {product.brand && (
          <Link
            to={`/products?brand=${encodeURIComponent(product.brand)}`}
            className="text-sm font-medium text-primary hover:underline"
            aria-label={t("product.brandLink", { brand: product.brand })}
          >
            {product.brand}
          </Link>
        )}
        <h1 className="mt-1 text-2xl leading-tight font-semibold tracking-tight text-fg sm:text-3xl">
          {product.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-fg-muted">
          <button
            type="button"
            onClick={onReadReviews}
            className="inline-flex cursor-pointer items-center gap-2 rounded hover:underline"
          >
            <Rating value={rating.rating} size="md" />
            <span>{t("rating.count", { count: rating.count })}</span>
          </button>
          <span className="font-mono text-xs">{t("product.skuValue", { sku: product.sku })}</span>
        </div>
      </div>

      <section
        aria-label={t("product.buy.label")}
        className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 shadow-card"
      >
        <div className="flex flex-col gap-2">
          <ProductPrice product={product} size="lg" />
          {flash?.endsAt && (
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 font-medium text-danger">
                <Zap className="size-3.5 fill-current" aria-hidden="true" />
                {t("product.flashDeal", { name: flashName(flash) })}
              </span>
              <Countdown until={Date.parse(flash.endsAt)} className="text-danger" />
            </p>
          )}
          <StockLine product={product} form={form} />
        </div>

        {product.variants.length > 0 && (
          <VariantPicker
            product={product}
            selection={form.selection}
            onChange={form.setSelection}
            invalid={form.invalid}
            idPrefix={form.idPrefix}
            onOpenSizeGuide={onOpenSizeGuide}
          />
        )}

        {product.subscribable && buyable && <SubscribeOptions form={form} />}

        {buyable && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-fg" aria-hidden="true">
              {t("common.quantity")}
            </span>
            <QuantityStepper
              value={form.quantity}
              onChange={form.setQuantity}
              min={1}
              max={form.maxQuantity}
              label={t("common.quantityFor", { name: product.title })}
            />
            {product.maxPerOrder < 10 && (
              <span className="text-xs text-fg-subtle">
                {t("product.buy.quantityHint", { count: product.maxPerOrder })}
              </span>
            )}
          </div>
        )}

        <div ref={actionsRef}>
          <PurchaseActions product={product} form={form} />
        </div>

        {buyable && <BnplMessage total={total} />}

        <div className="-mx-1 flex flex-wrap items-center gap-1 border-t border-border pt-3">
          <WishlistButton
            product={product}
            variantId={form.variantId}
            className="shadow-none ring-0"
          />
          <PriceAlertButton product={product} variantId={form.variantId} price={form.live.price} />
          <CompareToggle product={product} variant="button" className="border-transparent" />
          <ShareButton
            path={productPath(product)}
            title={product.title}
            text={product.description.slice(0, 120)}
            productId={product.id}
            iconOnly
            className="ms-auto"
          />
        </div>
      </section>

      <section
        aria-label={t("product.delivery.title")}
        className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5"
      >
        <DeliveryEstimate product={product} price={form.unitPrice} />
        <CollectInStore
          product={product}
          stock={stockFor(product, form.complete ? form.variantId : null)}
          variantLabel={form.variantLabel}
        />
      </section>

      <ul className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: RotateCcw,
            title: t("product.trust.returns"),
            value: product.freeReturns ? t("card.freeReturns") : text.returns(product.returnWindow),
            detail: product.freeReturns ? text.returns(product.returnWindow) : null,
          },
          {
            icon: ShieldCheck,
            title: t("product.trust.warranty"),
            value: text.duration(product.warranty),
            detail: null,
          },
          {
            icon: Lock,
            title: t("product.trust.secure"),
            value: t("product.trust.secureBody"),
            detail: null,
          },
        ].map((item) => (
          <li key={item.title} className="flex items-start gap-2.5 rounded-xl bg-surface-2/60 p-3">
            <item.icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 text-sm">
              <span className="block text-xs text-fg-subtle">{item.title}</span>
              <span className="block font-medium text-fg">{item.value}</span>
              {item.detail && <span className="block text-xs text-fg-muted">{item.detail}</span>}
            </span>
          </li>
        ))}
      </ul>

      {product.ageRestricted && (
        <p className="flex items-center gap-2 text-sm text-fg-muted">
          <BadgeCheck className="size-4 text-warning" aria-hidden="true" />
          {t("product.ageRestricted")}
        </p>
      )}
    </div>
  );
}
