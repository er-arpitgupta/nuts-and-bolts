import { useState } from "react";
import { Link } from "react-router";
import { ShoppingBag } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import { Button, Select, toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import { cartActions } from "@/entities/cart";
import {
  ProductImage,
  productPath,
  useColorLabel,
  variantLabel,
  type RetailProduct,
} from "@/entities/product";
import { unitPriceFor, usePromotions } from "@/entities/promotion";
import { missingOptions } from "@/features/variant-picker/model/selection";
import type { PurchaseForm } from "@/features/purchase/usePurchaseForm";

const round2 = (value: number) => Math.round(value * 100) / 100;

/** First in-stock variant of a product (bundle items start with it). */
const firstInStock = (product: RetailProduct) =>
  product.variants.find((variant) => variant.stock > 0)?.id ?? null;

/**
 * "Frequently bought together": this product (with the options chosen above) and complementary
 * products, each with a checkbox (and an option picker when it has colours or sizes), the total
 * of the selection and one button to add them all.
 */
export function BundleOffer({
  product,
  form,
  companions,
}: {
  product: RetailProduct;
  form: PurchaseForm;
  companions: readonly RetailProduct[];
}) {
  const { t, formatMoney } = useI18n();
  const colorLabel = useColorLabel();
  const promotions = usePromotions();
  const bump = useUiStore((state) => state.bumpCart);
  const [now] = useState(() => Date.now());
  const mainAvailable = form.state === "available" || form.state === "preorder";
  const [checked, setChecked] = useState<Record<number, boolean>>(() =>
    Object.fromEntries([product, ...companions].map((item) => [item.id, true]))
  );
  const [variants, setVariants] = useState<Record<number, string | null>>(() =>
    Object.fromEntries(companions.map((item) => [item.id, firstInStock(item)]))
  );
  const items = [product, ...companions];
  const included = items.filter(
    (item) => checked[item.id] && (item.id !== product.id || mainAvailable)
  );
  const total = round2(
    included.reduce(
      (sum, item) =>
        sum + (item.id === product.id ? form.live.price : unitPriceFor(item, promotions, now)),
      0
    )
  );

  const add = () => {
    if (!included.length) return;
    const withMain = included.some((item) => item.id === product.id);
    // The main product needs its options first: the buy box shows what is missing.
    if (withMain && missingOptions(product, form.selection).length) {
      form.submit("cart");
      return;
    }
    for (const item of included) {
      const variantId = item.id === product.id ? form.variantId : (variants[item.id] ?? null);
      cartActions.add(item, { variantId, quantity: 1 });
      track("add_to_cart", {
        productId: item.id,
        variantId,
        quantity: 1,
        price: item.id === product.id ? form.live.price : unitPriceFor(item, promotions, now),
        source: "bundle",
      });
    }
    bump();
    toast.success(t("product.bundle.added", { count: included.length }), {
      action: { label: t("card.viewCart"), onClick: openCart },
    });
    openCart();
  };

  return (
    <section
      aria-labelledby="bundle-title"
      className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6"
    >
      <h2 id="bundle-title" className="text-xl font-semibold tracking-tight text-fg">
        {t("product.bundle.title")}
      </h2>
      <p className="mt-1 text-sm text-fg-muted">{t("product.bundle.description")}</p>
      <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-center">
        <ul className="flex flex-1 flex-col gap-3">
          {items.map((item) => {
            const main = item.id === product.id;
            const disabled = main && !mainAvailable;
            const isChecked = Boolean(checked[item.id]) && !disabled;
            const price = main ? form.live.price : unitPriceFor(item, promotions, now);
            const inStock = item.variants.filter((variant) => variant.stock > 0);
            return (
              <li key={item.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                  <label
                    className={cn(
                      "flex flex-1 cursor-pointer items-center gap-3 rounded-2xl border p-3 transition-colors",
                      isChecked ? "border-primary/50 bg-primary-soft/30" : "border-border",
                      disabled && "cursor-not-allowed opacity-60"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={disabled}
                      onChange={(event) =>
                        setChecked((current) => ({ ...current, [item.id]: event.target.checked }))
                      }
                      className="size-4 shrink-0"
                      aria-label={t("product.bundle.include", { name: item.title })}
                    />
                    <span className="w-16 shrink-0">
                      <ProductImage product={item} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      {main && (
                        <span className="text-xs font-medium text-primary">
                          {t("product.bundle.thisItem")}
                        </span>
                      )}
                      {main ? (
                        <span className="line-clamp-2 text-sm font-medium text-fg">
                          {item.title}
                        </span>
                      ) : (
                        <Link
                          to={productPath(item)}
                          className="line-clamp-2 text-sm font-medium text-fg hover:text-primary"
                        >
                          {item.title}
                        </Link>
                      )}
                      {main && form.variantLabel && (
                        <span className="text-xs text-fg-subtle">{form.variantLabel}</span>
                      )}
                      <span className="text-sm font-semibold text-fg tabular-nums">
                        {formatMoney(price)}
                      </span>
                    </span>
                  </label>
                  {!main && inStock.length > 1 && (
                    <Select
                      selectSize="sm"
                      aria-label={t("product.bundle.option", { name: item.title })}
                      value={variants[item.id] ?? inStock[0]!.id}
                      onValueChange={(value) =>
                        setVariants((current) => ({ ...current, [item.id]: value }))
                      }
                      options={inStock.map((variant) => ({
                        value: variant.id,
                        label: variantLabel(variant, colorLabel) ?? variant.sku,
                      }))}
                      className="sm:w-44"
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col gap-3 rounded-2xl bg-surface-2/60 p-4 lg:w-64">
          <p className="text-sm text-fg-muted" aria-live="polite">
            {t("product.bundle.total", { count: included.length })}
            <span className="mt-0.5 block text-2xl font-semibold text-fg tabular-nums">
              {formatMoney(total)}
            </span>
          </p>
          <Button
            onClick={add}
            disabled={!included.length}
            icon={<ShoppingBag aria-hidden="true" />}
          >
            {t("product.bundle.add", { count: included.length })}
          </Button>
        </div>
      </div>
    </section>
  );
}
