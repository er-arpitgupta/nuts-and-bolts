import type { ReactNode } from "react";
import { Link } from "react-router";
import { X } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import {
  ProductImage,
  ProductPrice,
  StockBadge,
  categoryPath,
  productPath,
  useCategoryLabel,
  useProductActivity,
  useProductText,
  type Product,
} from "@/entities/product";
import { useCurrentUser } from "@/entities/user";
import { AddToCart } from "@/features/add-to-cart/AddToCart";
import { bestTier, valuesDiffer } from "../model/compare";

interface Row {
  id: string;
  label: MessageKey;
  /** Raw value used to detect differences. */
  value: (product: Product) => unknown;
  render: (product: Product) => ReactNode;
}

function useRows(): Row[] {
  const { t, formatNumber, formatPercent } = useI18n();
  const signedIn = Boolean(useCurrentUser());
  const text = useProductText();
  const categoryLabel = useCategoryLabel();
  const na = <span className="text-fg-subtle">{t("common.na")}</span>;
  return [
    {
      id: "sku",
      label: "product.skuLabel",
      value: (p) => p.sku,
      render: (p) => <span className="font-mono text-xs">{p.sku}</span>,
    },
    {
      id: "price",
      label: "compare.row.price",
      value: (p) => (signedIn ? p.price : null),
      render: (p) => <ProductPrice product={p} size="sm" />,
    },
    { id: "brand", label: "product.brand", value: (p) => p.brand, render: (p) => p.brand ?? na },
    {
      id: "category",
      label: "product.spec.category",
      value: (p) => p.category,
      render: (p) => (
        <Link to={categoryPath(p.category)} className="text-primary hover:underline">
          {categoryLabel(p.category)}
        </Link>
      ),
    },
    {
      id: "availability",
      label: "catalog.filter.availability",
      value: (p) => p.availability,
      render: (p) => <StockBadge product={p} showCount />,
    },
    {
      id: "moq",
      label: "product.spec.moq",
      value: (p) => p.moq,
      render: (p) => t("common.units", { count: p.moq }),
    },
    {
      id: "pack",
      label: "product.spec.packSize",
      value: (p) => p.packSize,
      render: (p) => t("product.packSize", { count: p.packSize }),
    },
    {
      id: "discount",
      label: "compare.row.discount",
      value: (p) => bestTier(p),
      render: (p) => {
        const tier = bestTier(p);
        return tier
          ? t("compare.upTo", { percent: formatPercent(tier.percent / 100), count: tier.minQty })
          : na;
      },
    },
    {
      id: "lead",
      label: "product.spec.leadTime",
      value: (p) => p.leadTime,
      render: (p) => text.leadTime(p.leadTime),
    },
    {
      id: "warranty",
      label: "product.warranty",
      value: (p) => p.warranty,
      render: (p) => text.duration(p.warranty),
    },
    {
      id: "returns",
      label: "product.returns",
      value: (p) => p.returnWindow,
      render: (p) => text.returns(p.returnWindow),
    },
    {
      id: "weight",
      label: "product.spec.weight",
      value: (p) => p.weightKg,
      render: (p) =>
        p.weightKg !== null
          ? t("product.spec.weightValue", { value: formatNumber(p.weightKg) })
          : na,
    },
    {
      id: "dimensions",
      label: "product.spec.dimensions",
      value: (p) => p.dimensionsCm,
      render: (p) =>
        p.dimensionsCm
          ? t("product.spec.dimensionsValue", {
              width: formatNumber(p.dimensionsCm.width),
              height: formatNumber(p.dimensionsCm.height),
              depth: formatNumber(p.dimensionsCm.depth),
            })
          : na,
    },
  ];
}

const stickyCell =
  "sticky start-0 z-10 bg-surface shadow-[inset_-1px_0_0_var(--color-border)] rtl:shadow-[inset_1px_0_0_var(--color-border)]";

/** Side-by-side table; the feature column stays visible while scrolling sideways on phones. */
export function CompareTable({ products, highlight }: { products: Product[]; highlight: boolean }) {
  const { t } = useI18n();
  const rows = useRows();
  const remove = useProductActivity((state) => state.removeFromCompare);

  return (
    <div className="relative overflow-x-auto rounded-2xl border border-border bg-surface shadow-card">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">{t("compare.tableCaption")}</caption>
        <thead>
          <tr>
            <th
              scope="col"
              className={cn(
                stickyCell,
                "w-32 p-4 text-start align-bottom text-xs font-medium text-fg-subtle sm:w-44"
              )}
            >
              {t("compare.feature")}
            </th>
            {products.map((product) => (
              <th
                scope="col"
                key={product.id}
                className="w-60 min-w-52 p-4 text-start align-top font-normal"
              >
                <div className="relative flex h-full flex-col">
                  <button
                    type="button"
                    onClick={() => remove(product.id)}
                    aria-label={t("compare.removeNamed", { name: product.title })}
                    title={t("product.compareRemove")}
                    className="absolute end-0 top-0 z-10 grid size-8 cursor-pointer place-items-center rounded-full border border-border bg-surface text-fg-muted shadow-xs transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                  <ProductImage product={product} morph className="mx-auto w-28 sm:w-32" />
                  <Link
                    to={productPath(product)}
                    viewTransition
                    className="mt-3 line-clamp-2 min-h-10 font-semibold text-fg hover:text-primary"
                  >
                    {product.title}
                  </Link>
                  <AddToCart product={product} className="mt-3" />
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const differs = valuesDiffer(products.map(row.value));
            const marked = highlight && differs;
            return (
              <tr key={row.id}>
                <th
                  scope="row"
                  className={cn(
                    stickyCell,
                    "border-t border-border p-4 text-start align-top font-medium text-fg-muted transition-colors",
                    marked && "bg-accent-soft text-accent-soft-fg"
                  )}
                >
                  {t(row.label)}
                  {marked && <span className="sr-only"> ({t("compare.differs")})</span>}
                </th>
                {products.map((product) => (
                  <td
                    key={product.id}
                    className={cn(
                      "border-t border-border p-4 align-top text-fg transition-[background-color,opacity]",
                      marked && "bg-accent-soft/40",
                      highlight && !differs && "opacity-55"
                    )}
                  >
                    {row.render(product)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
