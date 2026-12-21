import { Link } from "react-router";
import { Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, QuantityStepper, Select } from "@nb/ui";
import {
  ProductImage,
  productPath,
  useColorLabel,
  variantLabel,
  type RetailProduct,
} from "@/entities/product";
import { REGISTRY_LIMITS, type RegistryItem } from "@/entities/registry";

/** One gift on the host's registry: option, quantity wanted, what was bought and remove. */
export function RegistryItemRow({
  item,
  product,
  onWanted,
  onVariant,
  onRemove,
}: {
  item: RegistryItem;
  product: RetailProduct | undefined;
  onWanted: (wanted: number) => void;
  onVariant: (variantId: string) => void;
  onRemove: () => void;
}) {
  const { t } = useI18n();
  const colorLabel = useColorLabel();
  const name = product?.title ?? String(item.productId);
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {product ? (
          <ProductImage product={product} className="w-16 shrink-0" />
        ) : (
          <div className="skeleton size-16 shrink-0 rounded-xl" aria-hidden="true" />
        )}
        <div className="min-w-0">
          {product ? (
            <Link
              to={productPath(product)}
              className="line-clamp-2 text-sm font-medium text-fg hover:text-primary hover:underline"
            >
              {product.title}
            </Link>
          ) : (
            <p className="text-sm text-fg-muted">{t("registry.detail.unavailable")}</p>
          )}
          <p className="mt-0.5 text-xs text-fg-subtle">
            {t("registry.mine.bought", { count: item.purchased })}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {product && product.variants.length > 0 && (
          <Select
            aria-label={t("registry.mine.variantFor", { name })}
            value={item.variantId ?? ""}
            onValueChange={onVariant}
            selectSize="sm"
            className="w-40"
            options={product.variants.map((variant) => ({
              value: variant.id,
              label: variantLabel(variant, colorLabel) ?? variant.sku,
              disabled: variant.stock === 0,
            }))}
          />
        )}
        <QuantityStepper
          size="sm"
          value={item.wanted}
          min={Math.max(item.purchased, 1)}
          max={REGISTRY_LIMITS.wanted}
          label={t("registry.mine.wantedFor", { name })}
          onChange={onWanted}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("registry.mine.removeNamed", { name })}
          title={t("registry.mine.removeNamed", { name })}
          onClick={onRemove}
          className="text-fg-muted hover:text-danger"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
