import { Link } from "react-router";
import { Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { fromCents, toCents } from "@nb/platform/lib/money";
import { Button, Field, Input, Money, QuantityStepper } from "@nb/ui";
import {
  MAX_LINE_QTY,
  ProductImage,
  normalizeQuantity,
  productPath,
  unitPriceFor,
} from "@/entities/product";
import type { DraftErrors, DraftLine } from "../model/quotes";

/** Editable lines of a quote request: quantity (MOQ/pack aware) and an optional target price. */
export function QuoteDraftLines({
  lines,
  errors,
  onQuantity,
  onTarget,
  onRemove,
}: {
  lines: DraftLine[];
  errors: DraftErrors;
  onQuantity: (productId: number, quantity: number) => void;
  onTarget: (productId: number, value: string) => void;
  onRemove: (productId: number) => void;
}) {
  const { t, formatMoney } = useI18n();
  return (
    <ul className="divide-y divide-border">
      {lines.map(({ product, quantity, target }) => {
        const listPrice = unitPriceFor(product, quantity);
        const error = errors[product.id];
        return (
          <li key={product.id} className="flex animate-fade-in gap-4 py-4 first:pt-0 last:pb-0">
            <Link
              to={productPath(product)}
              tabIndex={-1}
              aria-hidden="true"
              className="w-16 shrink-0 sm:w-20"
            >
              <ProductImage product={product} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={productPath(product)}
                    className="line-clamp-2 text-sm font-medium text-fg hover:text-primary"
                  >
                    {product.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-fg-subtle">
                    <span className="font-mono">{product.sku}</span>
                    <span aria-hidden="true"> · </span>
                    {t("quotes.form.listPrice", { price: formatMoney(listPrice) })}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onRemove(product.id)}
                  aria-label={t("quotes.form.remove", { name: product.title })}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-fg" aria-hidden="true">
                    {t("common.quantity")}
                  </span>
                  <QuantityStepper
                    value={quantity}
                    min={product.moq}
                    step={product.packSize}
                    max={MAX_LINE_QTY}
                    normalize={(raw) => normalizeQuantity(product, raw)}
                    onChange={(next) => onQuantity(product.id, next)}
                    label={t("common.quantityFor", { name: product.title })}
                  />
                </div>
                <Field label={t("quotes.form.target")} error={error && t(error)} className="w-40">
                  <Input
                    value={target}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0.00"
                    aria-label={t("quotes.form.targetFor", { name: product.title })}
                    onChange={(event) =>
                      onTarget(product.id, event.target.value.replace(/[^\d.,]/g, ""))
                    }
                    startAdornment={<span className="text-xs font-medium">$</span>}
                    data-invalid={error ? "true" : undefined}
                  />
                </Field>
                <p className="ms-auto flex flex-col items-end">
                  <span className="text-xs text-fg-subtle">{t("quotes.form.listTotal")}</span>
                  <Money
                    value={fromCents(toCents(listPrice) * quantity)}
                    className="leading-7 font-semibold text-fg"
                  />
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
