import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Dialog, QuantityStepper, Rating, RemoteImg, buttonVariants } from "@nb/ui";
import { track } from "@/entities/analytics";
import {
  ProductBadges,
  ProductImage,
  ProductPrice,
  productPath,
  useCategoryLabel,
  type RetailProduct,
} from "@/entities/product";
import { combinedRating, publishedReviews, useReviewStore } from "@/entities/review";
import { Countdown } from "@/features/flash-sale/Countdown";
import { PurchaseActions } from "@/features/purchase/PurchaseActions";
import { usePurchaseForm } from "@/features/purchase/usePurchaseForm";
import { VariantPicker } from "@/features/variant-picker/VariantPicker";

const MAX_THUMBNAILS = 5;

/** Product summary in a dialog from a product card: pictures, price, options, quantity, add to cart. */
export default function QuickViewDialog({
  product,
  open,
  onClose,
}: {
  product: RetailProduct;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const idPrefix = useId();
  const categoryLabel = useCategoryLabel();
  const reviews = useReviewStore((state) => state.reviews);
  const rating = combinedRating(product, publishedReviews(reviews, product.id));
  const images = product.images.length
    ? product.images.slice(0, MAX_THUMBNAILS)
    : [product.thumbnail];
  const [image, setImage] = useState(0);
  const form = usePurchaseForm(product, { source: "quick_view", idPrefix, onAdded: onClose });
  const details = form.variantId
    ? `${productPath(product)}?variant=${encodeURIComponent(form.variantId)}`
    : productPath(product);

  useEffect(() => {
    if (open)
      track("view_item", { productId: product.id, price: product.price, source: "quick_view" });
  }, [open, product.id, product.price]);

  return (
    <Dialog open={open} onClose={onClose} size="xl" title={product.title}>
      <div className="grid gap-6 md:grid-cols-2 md:gap-8">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-2">
            <ProductImage
              key={images[image]}
              product={product}
              src={images[image]}
              placeholderSrc={image === 0 ? product.thumbnail : undefined}
              priority
              className="rounded-none bg-transparent"
            />
            <ProductBadges product={product} className="absolute start-3 top-3" />
          </div>
          {images.length > 1 && (
            <ul
              className="scrollbar-none flex gap-2 overflow-x-auto p-0.5"
              aria-label={t("product.gallery.thumbnails")}
            >
              {images.map((src, index) => (
                <li key={src} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setImage(index)}
                    aria-pressed={index === image}
                    aria-label={t("product.gallery.show", {
                      index: index + 1,
                      total: images.length,
                    })}
                    className={cn(
                      "block size-14 cursor-pointer overflow-hidden rounded-lg border-2 bg-surface-2 p-0.5",
                      index === image
                        ? "border-primary"
                        : "border-transparent hover:border-border-strong"
                    )}
                  >
                    <RemoteImg
                      src={index === 0 ? product.thumbnail : src}
                      alt=""
                      loading="lazy"
                      className="size-full object-contain mix-blend-multiply dark:mix-blend-normal"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <p className="text-sm font-medium text-primary">
              {product.brand ?? categoryLabel(product.category)}
            </p>
            <Link
              to={`${productPath(product)}#reviews`}
              className="mt-1.5 inline-flex rounded hover:underline"
              onClick={onClose}
            >
              <Rating value={rating.rating} count={rating.count} />
            </Link>
          </div>
          <div className="flex flex-col gap-1.5">
            <ProductPrice product={product} size="lg" />
            {form.live.flash?.endsAt && (
              <Countdown
                until={Date.parse(form.live.flash.endsAt)}
                className="text-sm text-danger"
              />
            )}
          </div>
          {product.variants.length > 0 && (
            <VariantPicker
              product={product}
              selection={form.selection}
              onChange={form.setSelection}
              invalid={form.invalid}
              idPrefix={idPrefix}
              compact
            />
          )}
          {form.state !== "soldOut" && form.state !== "underage" && (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg" id={`${idPrefix}-qty`}>
                {t("common.quantity")}
              </span>
              <QuantityStepper
                value={form.quantity}
                onChange={form.setQuantity}
                min={1}
                max={form.maxQuantity}
                label={t("common.quantityFor", { name: product.title })}
                className="w-max"
              />
            </div>
          )}
          <PurchaseActions product={product} form={form} showBuyNow={false} />
          <Link
            to={details}
            onClick={onClose}
            className={buttonVariants({ variant: "link", className: "w-max" })}
          >
            {t("product.quickView.details")}
            <ArrowRight className="flip-rtl" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Dialog>
  );
}
