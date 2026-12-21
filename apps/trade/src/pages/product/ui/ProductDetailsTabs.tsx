import { Link } from "react-router";
import { MapPin, PackageCheck, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, DescriptionList, Tabs } from "@nb/ui";
import { FREE_SHIPPING_THRESHOLD } from "@/entities/cart";
import { BRANCHES } from "@nb/commerce/location";
import { categoryPath, useCategoryLabel, useProductText, type Product } from "@/entities/product";

export type ProductTab = "description" | "specs" | "shipping";

function Specifications({ product }: { product: Product }) {
  const { t, formatNumber } = useI18n();
  const text = useProductText();
  const categoryLabel = useCategoryLabel();
  const na = t("common.na");
  const dimensions = product.dimensionsCm;
  const items = [
    { term: t("product.brand"), details: product.brand ?? na },
    { term: t("product.skuLabel"), details: <span className="font-mono">{product.sku}</span> },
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
    { term: t("product.warranty"), details: text.duration(product.warranty) },
    { term: t("product.returns"), details: text.returns(product.returnWindow) },
    { term: t("product.spec.leadTime"), details: text.leadTime(product.leadTime) },
    { term: t("product.spec.moq"), details: t("common.units", { count: product.moq }) },
    {
      term: t("product.spec.packSize"),
      details: t("product.packSize", { count: product.packSize }),
    },
  ];
  return <DescriptionList items={items} columns={2} className="max-w-4xl gap-y-5" />;
}

function Shipping({ product }: { product: Product }) {
  const { t, formatMoney } = useI18n();
  const text = useProductText();
  const items = [
    {
      icon: Truck,
      title: t("product.dispatch"),
      body: [text.leadTime(product.leadTime), t("product.shipping.backorder")],
    },
    {
      icon: PackageCheck,
      title: t("product.shipping.freeTitle"),
      body: [t("product.shipping.freeBody", { amount: formatMoney(FREE_SHIPPING_THRESHOLD) })],
    },
    {
      icon: MapPin,
      title: t("product.shipping.pickupTitle"),
      body: [t("product.shipping.pickupBody", { count: BRANCHES.length })],
    },
    { icon: RotateCcw, title: t("product.returns"), body: [text.returns(product.returnWindow)] },
    { icon: ShieldCheck, title: t("product.warranty"), body: [text.duration(product.warranty)] },
  ];
  return (
    <ul className="grid max-w-4xl gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.title} className="flex gap-3 rounded-xl border border-border p-4">
          <item.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-fg">{item.title}</h3>
            {item.body.map((line) => (
              <p key={line} className="mt-0.5 text-sm text-fg-muted">
                {line}
              </p>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Description, specifications and shipping information. */
export function ProductDetailsTabs({
  product,
  tab,
  onTabChange,
}: {
  product: Product;
  tab: ProductTab;
  onTabChange: (tab: ProductTab) => void;
}) {
  const { t } = useI18n();
  return (
    <Tabs<ProductTab>
      label={t("product.tabs.label")}
      value={tab}
      onValueChange={onTabChange}
      tabs={[
        {
          value: "description",
          label: t("product.tabs.description"),
          content: (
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
          ),
        },
        {
          value: "specs",
          label: t("product.tabs.specs"),
          content: <Specifications product={product} />,
        },
        {
          value: "shipping",
          label: t("product.tabs.shipping"),
          content: <Shipping product={product} />,
        },
      ]}
    />
  );
}
