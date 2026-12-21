import { useId } from "react";
import { Ruler } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useColorLabel, type RetailProduct } from "@/entities/product";
import {
  colorStock,
  needsColor,
  needsSize,
  sizeStock,
  type OptionKind,
  type Selection,
} from "./model/selection";

/**
 * Colour swatches and size buttons. Both are native radio groups (Tab to the group, arrow keys to
 * choose), so they work with every keyboard and screen reader. Sold-out options stay selectable so
 * shoppers can ask for a back-in-stock alert; they are struck through and announced as sold out.
 * `idPrefix` names the groups (`<prefix>-color`, `<prefix>-size`) so a form can focus them.
 */
export function VariantPicker({
  product,
  selection,
  onChange,
  invalid = [],
  onOpenSizeGuide,
  idPrefix,
  compact = false,
}: {
  product: RetailProduct;
  selection: Selection;
  onChange: (selection: Selection) => void;
  /** Options the shopper tried to skip (shown with an error). */
  invalid?: readonly OptionKind[];
  onOpenSizeGuide?: () => void;
  idPrefix?: string;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const colorLabel = useColorLabel();
  const generated = useId();
  const prefix = idPrefix ?? generated;
  // Pre-orders are sold before there is stock, so nothing is "sold out" yet.
  const soldOut = (stock: number) => !product.preorderDate && stock <= 0;
  const errorId = (kind: OptionKind) => `${prefix}-${kind}-error`;

  return (
    <div className={cn("flex flex-col", compact ? "gap-4" : "gap-5")}>
      {needsColor(product) && (
        <fieldset
          id={`${prefix}-color`}
          aria-describedby={invalid.includes("color") ? errorId("color") : undefined}
        >
          <legend className="mb-2.5 text-sm font-medium text-fg">
            {t("product.option.color")}
            {selection.color && (
              <span className="font-normal text-fg-muted">: {colorLabel(selection.color)}</span>
            )}
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {product.colors.map((color) => {
              const label = colorLabel(color.id);
              const out = soldOut(colorStock(product, color.id, selection.size));
              const checked = selection.color === color.id;
              return (
                <label key={color.id} className="relative cursor-pointer" title={label}>
                  <input
                    type="radio"
                    name={`${prefix}-color`}
                    value={color.id}
                    checked={checked}
                    onChange={() => onChange({ ...selection, color: color.id })}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative grid size-10 place-items-center rounded-full border-2 border-transparent transition-[border-color,transform] duration-200 peer-hover:scale-105 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                      checked ? "border-primary" : "peer-hover:border-border-strong",
                      out &&
                        "after:absolute after:inset-x-1 after:top-1/2 after:h-0.5 after:-translate-y-1/2 after:-rotate-45 after:rounded-full after:bg-fg-muted"
                    )}
                  >
                    <span
                      className={cn(
                        "size-7 rounded-full ring-1 ring-border-strong ring-inset",
                        out && "opacity-50"
                      )}
                      style={{ backgroundColor: color.hex }}
                    />
                  </span>
                  <span className="sr-only">
                    {label}
                    {out && `, ${t("card.soldOut")}`}
                  </span>
                </label>
              );
            })}
          </div>
          {invalid.includes("color") && (
            <p id={errorId("color")} role="alert" className="mt-2 text-xs font-medium text-danger">
              {t("product.option.chooseColor")}
            </p>
          )}
        </fieldset>
      )}

      {needsSize(product) && (
        <fieldset
          id={`${prefix}-size`}
          className="relative"
          aria-describedby={invalid.includes("size") ? errorId("size") : undefined}
        >
          <legend className="mb-2.5 text-sm font-medium text-fg">
            {t("product.option.size")}
            {selection.size && (
              <span className="font-normal text-fg-muted">: {selection.size}</span>
            )}
          </legend>
          {onOpenSizeGuide && product.sizeGuide && (
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="absolute end-0 top-0 inline-flex cursor-pointer items-center gap-1.5 rounded text-sm font-medium text-primary hover:underline"
            >
              <Ruler className="size-4" aria-hidden="true" />
              {t("product.sizeGuide.open")}
            </button>
          )}
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((size) => {
              const out = soldOut(sizeStock(product, size, selection.color));
              const checked = selection.size === size;
              return (
                <label key={size} className="cursor-pointer">
                  <input
                    type="radio"
                    name={`${prefix}-size`}
                    value={size}
                    checked={checked}
                    onChange={() => onChange({ ...selection, size })}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid h-10 min-w-12 place-items-center rounded-lg border px-3 text-sm font-medium tabular-nums transition-[border-color,background-color,color] duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                      checked
                        ? "border-primary bg-primary-soft text-primary-soft-fg ring-1 ring-primary"
                        : "border-border bg-surface text-fg peer-hover:border-border-strong",
                      out && "text-fg-subtle line-through decoration-1",
                      invalid.includes("size") && !checked && "border-danger/60"
                    )}
                  >
                    {size}
                  </span>
                  <span className="sr-only">
                    {size}
                    {out && `, ${t("card.soldOut")}`}
                  </span>
                </label>
              );
            })}
          </div>
          {invalid.includes("size") && (
            <p id={errorId("size")} role="alert" className="mt-2 text-xs font-medium text-danger">
              {t("product.option.chooseSize")}
            </p>
          )}
        </fieldset>
      )}
    </div>
  );
}
