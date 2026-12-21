import type { ReactNode } from "react";
import { Link } from "react-router";
import { X } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Rating } from "@nb/ui";
import {
  ColorDots,
  ProductImage,
  ProductPrice,
  categoryPath,
  productPath,
  useCategoryLabel,
  useColorLabel,
  useLivePrice,
  useProductActivity,
  useProductText,
  type RetailProduct,
} from "@/entities/product";
import { combinedRating, publishedReviews, useReviewStore } from "@/entities/review";
import { QuickAddButton } from "@/features/add-to-cart/QuickAddButton";
import { QuickViewButton } from "@/features/quick-view/QuickViewButton";
import { sizeRange, valuesDiffer } from "../model/compare";

interface Row {
  id: string;
  label: string;
  /** Raw value used to detect differences. */
  value: (product: RetailProduct) => unknown;
  render: (product: RetailProduct) => ReactNode;
}

function Discount({ product }: { product: RetailProduct }) {
  const { t, formatPercent } = useI18n();
  const { percent } = useLivePrice(product);
  return percent > 0 ? (
    <span className="font-medium text-danger">
      {t("card.off", { percent: formatPercent(percent / 100) })}
    </span>
  ) : (
    <span className="text-fg-subtle">{t("common.na")}</span>
  );
}

function useRows(): Row[] {
  const { t, formatNumber, formatList } = useI18n();
  const text = useProductText();
  const categoryLabel = useCategoryLabel();
  const colorLabel = useColorLabel();
  const reviews = useReviewStore((state) => state.reviews);
  const na = <span className="text-fg-subtle">{t("common.na")}</span>;
  const rating = (product: RetailProduct) =>
    combinedRating(product, publishedReviews(reviews, product.id));
  return [
    {
      id: "price",
      label: t("compare.row.price"),
      value: (p) => p.price,
      render: (p) => <ProductPrice product={p} size="sm" />,
    },
    {
      id: "rating",
      label: t("compare.row.rating"),
      value: (p) => rating(p).rating,
      render: (p) => <Rating value={rating(p).rating} count={rating(p).count} />,
    },
    {
      id: "discount",
      label: t("compare.row.discount"),
      value: (p) => p.discountPercent,
      render: (p) => <Discount product={p} />,
    },
    {
      id: "brand",
      label: t("compare.row.brand"),
      value: (p) => p.brand,
      render: (p) => p.brand ?? na,
    },
    {
      id: "category",
      label: t("compare.row.category"),
      value: (p) => p.category,
      render: (p) => (
        <Link to={categoryPath(p.category)} className="text-primary hover:underline">
          {categoryLabel(p.category)}
        </Link>
      ),
    },
    {
      id: "availability",
      label: t("compare.row.availability"),
      value: (p) => (p.preorderDate ? "preorder" : p.availability),
      render: (p) =>
        p.preorderDate ? t("card.badge.preorder") : t(`catalog.stock.${p.availability}`),
    },
    {
      id: "colors",
      label: t("compare.row.colors"),
      value: (p) => p.colors.map((color) => color.id),
      render: (p) =>
        p.colors.length ? (
          <span className="flex flex-col gap-1">
            <ColorDots colors={p.colors} max={6} />
            <span className="text-xs text-fg-muted">
              {formatList(p.colors.map((color) => colorLabel(color.id)))}
            </span>
          </span>
        ) : (
          na
        ),
    },
    {
      id: "sizes",
      label: t("compare.row.sizes"),
      value: (p) => p.sizes,
      render: (p) => sizeRange(p.sizes) ?? na,
    },
    {
      id: "returns",
      label: t("compare.row.returns"),
      value: (p) => [p.freeReturns, p.returnWindow],
      render: (p) =>
        p.freeReturns ? (
          <span>
            <span className="block font-medium text-success">{t("card.freeReturns")}</span>
            <span className="text-xs text-fg-muted">{text.returns(p.returnWindow)}</span>
          </span>
        ) : (
          text.returns(p.returnWindow)
        ),
    },
    {
      id: "warranty",
      label: t("compare.row.warranty"),
      value: (p) => p.warranty,
      render: (p) => text.duration(p.warranty),
    },
    {
      id: "dispatch",
      label: t("compare.row.dispatch"),
      value: (p) => p.leadTime,
      render: (p) => text.leadTime(p.leadTime),
    },
    {
      id: "subscribe",
      label: t("compare.row.subscribe"),
      value: (p) => p.subscribable,
      render: (p) => (p.subscribable ? t("common.yes") : t("common.no")),
    },
    {
      id: "weight",
      label: t("compare.row.weight"),
      value: (p) => p.weightKg,
      render: (p) =>
        p.weightKg !== null
          ? t("product.spec.weightValue", { value: formatNumber(p.weightKg) })
          : na,
    },
    {
      id: "dimensions",
      label: t("compare.row.dimensions"),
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

/** Side-by-side table; the feature column stays put while the products scroll sideways on phones. */
export function CompareTable({
  products,
  highlight,
}: {
  products: RetailProduct[];
  highlight: boolean;
}) {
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
                "w-28 p-4 text-start align-bottom text-xs font-medium text-fg-subtle sm:w-44"
              )}
            >
              {t("compare.feature")}
            </th>
            {products.map((product) => (
              <th
                scope="col"
                key={product.id}
                className="w-60 min-w-48 p-4 text-start align-top font-normal"
              >
                <div className="relative flex h-full flex-col">
                  <button
                    type="button"
                    onClick={() => remove(product.id)}
                    aria-label={t("compare.removeNamed", { name: product.title })}
                    title={t("compare.remove")}
                    className="absolute end-0 top-0 z-10 grid size-8 cursor-pointer place-items-center rounded-full border border-border bg-surface text-fg-muted shadow-xs transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                  <ProductImage product={product} className="mx-auto w-28 sm:w-32" />
                  <Link
                    to={productPath(product)}
                    className="mt-3 line-clamp-2 min-h-10 font-semibold text-fg hover:text-primary"
                  >
                    {product.title}
                  </Link>
                  <div className="mt-3">
                    {product.variants.length || product.ageRestricted ? (
                      <QuickViewButton product={product} appearance="choose" />
                    ) : (
                      <QuickAddButton product={product} />
                    )}
                  </div>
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
                  {row.label}
                  {marked && <span className="sr-only"> ({t("compare.differs")})</span>}
                </th>
                {products.map((product) => (
                  <td
                    key={product.id}
                    className={cn(
                      "border-t border-border p-4 align-top text-fg transition-[background-color]",
                      marked && "bg-accent-soft/40"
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
