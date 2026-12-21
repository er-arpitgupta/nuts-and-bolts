import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Alert, Button, Dialog } from "@nb/ui";
import { findVariant, useColorLabel, type RetailProduct } from "@/entities/product";

/** Colour and size choice for a product with options (moving it from the wishlist to the cart). */
export function OptionsDialog({
  product,
  initialVariantId,
  open,
  onClose,
  onAdd,
}: {
  product: RetailProduct;
  initialVariantId: string | null;
  open: boolean;
  onClose: () => void;
  onAdd: (variantId: string) => void;
}) {
  const { t } = useI18n();
  const colorLabel = useColorLabel();
  const initial = product.variants.find((variant) => variant.id === initialVariantId) ?? null;
  const [color, setColor] = useState<string | null>(
    initial?.color ?? product.colors[0]?.id ?? null
  );
  const [size, setSize] = useState<string | null>(initial?.size ?? null);
  const needsSize = product.sizes.length > 0;
  const variant = findVariant(product, color, needsSize ? size : null);
  const soldOut = variant !== null && variant.stock <= 0;
  const chip =
    "inline-flex min-w-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-fg transition-colors hover:border-border-strong has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary-soft-fg has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:opacity-50";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("wishlist.options.title")}
      description={t("wishlist.options.description", { name: product.title })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            icon={<ShoppingBag aria-hidden="true" />}
            disabled={!variant || soldOut}
            onClick={() => variant && onAdd(variant.id)}
          >
            {t("wishlist.options.add")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {product.colors.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-fg">
              {t("wishlist.options.color")}
            </legend>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((option) => (
                <label key={option.id} className={chip}>
                  <input
                    type="radio"
                    name="wishlist-color"
                    value={option.id}
                    checked={color === option.id}
                    onChange={() => setColor(option.id)}
                    className="sr-only"
                  />
                  <span
                    className="size-4 rounded-full ring-1 ring-border-strong ring-inset"
                    style={{ backgroundColor: option.hex }}
                    aria-hidden="true"
                  />
                  {colorLabel(option.id)}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {needsSize && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-fg">
              {t("wishlist.options.size")}
            </legend>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((option) => {
                const stock = findVariant(product, color, option)?.stock ?? 0;
                return (
                  <label key={option} className={cn(chip, stock <= 0 && "line-through")}>
                    <input
                      type="radio"
                      name="wishlist-size"
                      value={option}
                      checked={size === option}
                      disabled={stock <= 0}
                      onChange={() => setSize(option)}
                      className="sr-only"
                    />
                    {option}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        {soldOut && <Alert tone="warning">{t("wishlist.options.soldOut")}</Alert>}
        {!variant && <p className="text-sm text-fg-muted">{t("wishlist.options.choose")}</p>}
      </div>
    </Dialog>
  );
}
