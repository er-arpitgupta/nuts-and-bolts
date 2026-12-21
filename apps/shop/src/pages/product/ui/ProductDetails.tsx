import type { ReactNode } from "react";
import { Link } from "react-router";
import { MapPin, PackageCheck, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useIsDesktop } from "@nb/platform/hooks/useMediaQuery";
import { Accordion, Badge, DescriptionList, Tabs } from "@nb/ui";
import { BRANCHES } from "@nb/commerce/location";
import {
  categoryPath,
  useCategoryLabel,
  useColorLabel,
  useProductText,
  type RetailProduct,
} from "@/entities/product";
import { ProductQuestions } from "@/features/qa/ProductQuestions";
import { ProductReviews } from "@/features/reviews/ProductReviews";

export type ProductTab = "description" | "specs" | "shipping" | "reviews" | "questions";

function Description({ product }: { product: RetailProduct }) {
  const { t } = useI18n();
  return (
    <div className="max-w-3xl">
      <p className="leading-relaxed text-fg-muted">{product.description}</p>
      {product.tags.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2" aria-label={t("product.spec.tags")}>
          {product.tags.map((tag) => (
            <li key={tag}>
              <Badge tone="neutral">{tag}</Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Specifications({ product }: { product: RetailProduct }) {
  const { t, formatNumber, formatList } = useI18n();
  const text = useProductText();
  const categoryLabel = useCategoryLabel();
  const colorLabel = useColorLabel();
  const na = t("common.na");
  const dimensions = product.dimensionsCm;
  const items: Array<{ term: ReactNode; details: ReactNode }> = [
    { term: t("product.spec.brand"), details: product.brand ?? na },
    { term: t("product.spec.sku"), details: <span className="font-mono">{product.sku}</span> },
    {
      term: t("product.spec.barcode"),
      details: product.barcode ? <span className="font-mono">{product.barcode}</span> : na,
    },
    {
      term: t("product.spec.category"),
      details: (
        <Link to={categoryPath(product.category)} className="text-primary hover:underline">
          {categoryLabel(product.category)}
        </Link>
      ),
    },
    ...(product.colors.length
      ? [
          {
            term: t("product.spec.colors"),
            details: formatList(product.colors.map((color) => colorLabel(color.id))),
          },
        ]
      : []),
    ...(product.sizes.length
      ? [{ term: t("product.spec.sizes"), details: product.sizes.join(", ") }]
      : []),
    {
      term: t("product.spec.weight"),
      details:
        product.weightKg !== null
          ? t("product.spec.weightValue", { value: formatNumber(product.weightKg) })
          : na,
    },
    {
      term: t("product.spec.dimensions"),
      details: dimensions
        ? t("product.spec.dimensionsValue", {
            width: formatNumber(dimensions.width),
            height: formatNumber(dimensions.height),
            depth: formatNumber(dimensions.depth),
          })
        : na,
    },
    { term: t("product.spec.warranty"), details: text.duration(product.warranty) },
    { term: t("product.spec.leadTime"), details: text.leadTime(product.leadTime) },
    { term: t("product.spec.returns"), details: text.returns(product.returnWindow) },
  ];
  return <DescriptionList items={items} columns={2} className="max-w-4xl gap-y-5" />;
}

function ShippingReturns({
  product,
  freeShippingFrom,
}: {
  product: RetailProduct;
  freeShippingFrom: number | null;
}) {
  const { t, formatMoney } = useI18n();
  const text = useProductText();
  const items = [
    {
      icon: Truck,
      title: t("product.shipping.dispatchTitle"),
      body: text.leadTime(product.leadTime),
    },
    {
      icon: PackageCheck,
      title: t("product.shipping.deliveryTitle"),
      body: t("product.shipping.deliveryBody"),
    },
    ...(freeShippingFrom !== null
      ? [
          {
            icon: PackageCheck,
            title: t("product.shipping.freeTitle"),
            body: t("product.shipping.freeBody", { amount: formatMoney(freeShippingFrom) }),
          },
        ]
      : []),
    {
      icon: MapPin,
      title: t("product.shipping.collectTitle"),
      body: t("product.shipping.collectBody", { count: BRANCHES.length }),
    },
    {
      icon: RotateCcw,
      title: t("product.shipping.returnsTitle"),
      body:
        product.returnWindow.kind === "none"
          ? t("product.shipping.returnsNone")
          : t("product.shipping.returnsFree", { duration: text.duration(product.returnWindow) }),
    },
    {
      icon: ShieldCheck,
      title: t("product.shipping.warrantyTitle"),
      body:
        product.warranty.kind === "none"
          ? t("product.shipping.noWarranty")
          : t("product.shipping.warrantyBody", { duration: text.duration(product.warranty) }),
    },
  ];
  return (
    <ul className="grid max-w-4xl gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.title} className="flex gap-3 rounded-xl border border-border p-4">
          <item.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-fg">{item.title}</h3>
            <p className="mt-0.5 text-sm text-fg-muted">{item.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

const countBadge = (count: number) => (
  <span className="rounded-full bg-surface-2 px-1.5 text-xs text-fg-muted tabular-nums">
    {count}
  </span>
);

/**
 * Description, specifications, shipping & returns, reviews and questions: tabs on larger screens,
 * an accordion on phones. Each panel has an id (`pdp-<tab>`) for in-page links.
 */
export function ProductDetails({
  product,
  tab,
  onTabChange,
  reviewCount,
  questionCount,
  writing,
  onWritingChange,
  freeShippingFrom,
}: {
  product: RetailProduct;
  tab: ProductTab;
  onTabChange: (tab: ProductTab) => void;
  reviewCount: number;
  questionCount: number;
  writing: boolean;
  onWritingChange: (writing: boolean) => void;
  freeShippingFrom: number | null;
}) {
  const { t } = useI18n();
  const isDesktop = useIsDesktop();
  const panels: Array<{ value: ProductTab; label: string; badge?: ReactNode; content: ReactNode }> =
    [
      {
        value: "description",
        label: t("product.tabs.description"),
        content: <Description product={product} />,
      },
      {
        value: "specs",
        label: t("product.tabs.specs"),
        content: <Specifications product={product} />,
      },
      {
        value: "shipping",
        label: t("product.tabs.shipping"),
        content: <ShippingReturns product={product} freeShippingFrom={freeShippingFrom} />,
      },
      {
        value: "reviews",
        label: t("product.tabs.reviews"),
        badge: countBadge(reviewCount),
        content: (
          <ProductReviews product={product} writing={writing} onWritingChange={onWritingChange} />
        ),
      },
      {
        value: "questions",
        label: t("product.tabs.questions"),
        badge: countBadge(questionCount),
        content: <ProductQuestions product={product} />,
      },
    ];

  if (isDesktop)
    return (
      <Tabs<ProductTab>
        label={t("product.tabs.label")}
        value={tab}
        onValueChange={onTabChange}
        tabs={panels}
      />
    );

  return (
    <Accordion
      items={panels.map((panel) => ({
        id: `pdp-${panel.value}`,
        defaultOpen: panel.value === tab,
        title: (
          <span className="flex items-center gap-2">
            {panel.label}
            {panel.badge}
          </span>
        ),
        content: panel.content,
      }))}
    />
  );
}
