import { useState } from "react";
import { Link } from "react-router";
import { Check, Clock, Copy, FileText, Package, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge, buttonVariants, toast } from "@nb/ui";
import {
  ProductPrice,
  StockBadge,
  TierTable,
  backorderedUnits,
  categoryPath,
  nextTier,
  useCategoryLabel,
  useProductText,
  type Product,
} from "@/entities/product";
import { useCurrentUser } from "@/entities/user";
import { AddToCart } from "@/features/add-to-cart/AddToCart";
import { CompareToggle } from "@nb/commerce/compare";
import { AddToListButton } from "@/features/lists/AddToListDialog";
import { lineTotal } from "../model/product";
import { BranchAvailability } from "./BranchAvailability";

function SkuCopy({ sku }: { sku: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!navigator.clipboard) {
      toast.error(t("product.copyFailed"));
      return;
    }
    navigator.clipboard.writeText(sku).then(
      () => {
        setCopied(true);
        toast.success(t("common.copied"), { description: sku, duration: 2000 });
        setTimeout(() => setCopied(false), 1600);
      },
      () => toast.error(t("product.copyFailed"))
    );
  };
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-fg-subtle">{t("product.skuLabel")}</span>
      <span className="font-mono text-fg">{sku}</span>
      <button
        type="button"
        onClick={copy}
        aria-label={t("product.copySku")}
        title={t("product.copySku")}
        className="grid size-7 cursor-pointer place-items-center rounded-md text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg"
      >
        {copied ? (
          <Check className="size-3.5 animate-pop text-success" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
    </span>
  );
}

/** Volume discounts without prices (guests do not see account prices). */
function GuestTiers({ product }: { product: Product }) {
  const { t, formatPercent } = useI18n();
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold text-fg">{t("product.volumePricing")}</h2>
      <ul className="flex flex-wrap gap-2">
        {product.tiers.map((tier, index) => {
          const next = product.tiers[index + 1];
          return (
            <li
              key={tier.minQty}
              className="rounded-lg border border-border bg-surface-2/60 px-3 py-2 text-sm"
            >
              <span className="block text-fg">
                {next
                  ? t("product.tierRangeBetween", { min: tier.minQty, max: next.minQty - 1 })
                  : t("product.tierRange", { min: tier.minQty })}
              </span>
              <span className="block text-xs font-medium text-success">
                {tier.discountPercent > 0
                  ? t("product.tierSave", { percent: formatPercent(tier.discountPercent / 100) })
                  : t("product.basePrice")}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TrustBadges({ product }: { product: Product }) {
  const { t } = useI18n();
  const text = useProductText();
  const items = [
    { icon: ShieldCheck, title: t("product.warranty"), value: text.duration(product.warranty) },
    { icon: RotateCcw, title: t("product.returns"), value: text.returns(product.returnWindow) },
    { icon: Truck, title: t("product.dispatch"), value: text.leadTime(product.leadTime) },
  ];
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <li key={item.title} className="flex items-start gap-2.5 rounded-xl bg-surface-2/60 p-3">
          <item.icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 text-sm">
            <span className="block text-xs text-fg-subtle">{item.title}</span>
            <span className="block font-medium text-fg">{item.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Title block, price for the selected quantity, volume tiers, buy actions, branch stock and trust badges. */
export function ProductInfo({ product }: { product: Product }) {
  const { t, formatMoney } = useI18n();
  const user = useCurrentUser();
  const categoryLabel = useCategoryLabel();
  const text = useProductText();
  const [quantity, setQuantity] = useState(product.moq);
  const upcoming = nextTier(product, quantity);
  const backordered = backorderedUnits(product, quantity);
  const quotePath = `/account/quotes/new?product=${product.id}&qty=${quantity}`;
  const quoteHref = user ? quotePath : `/login?redirect=${encodeURIComponent(quotePath)}`;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div>
        <Link
          to={categoryPath(product.category)}
          className="text-sm font-medium text-primary hover:underline"
        >
          {categoryLabel(product.category)}
        </Link>
        <h1 className="mt-1.5 text-2xl leading-tight font-semibold tracking-tight text-fg sm:text-3xl">
          {product.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-fg-muted">
          {product.brand && (
            <Link
              to={`/products?brand=${encodeURIComponent(product.brand)}`}
              className="hover:text-fg hover:underline"
            >
              {t("product.by", { brand: product.brand })}
            </Link>
          )}
          <SkuCopy sku={product.sku} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <StockBadge product={product} showCount />
        <span className="inline-flex items-center gap-1.5 text-fg-muted">
          <Clock className="size-4" aria-hidden="true" />
          {text.leadTime(product.leadTime)}
        </span>
      </div>

      <section
        aria-label={t("product.buyBox")}
        className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card"
      >
        <div>
          <ProductPrice product={product} quantity={quantity} size="lg" />
          {user && (
            <p className="mt-1 text-sm text-fg-muted tabular-nums" aria-live="polite">
              {t("product.lineTotal", {
                total: formatMoney(lineTotal(product, quantity)),
                count: quantity,
              })}
            </p>
          )}
        </div>

        {user ? (
          <div>
            <h2 className="mb-1 text-sm font-semibold text-fg">{t("product.volumePricing")}</h2>
            <TierTable product={product} quantity={quantity} />
          </div>
        ) : (
          <GuestTiers product={product} />
        )}

        {user && (
          <p
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium",
              upcoming ? "bg-success-soft text-success" : "bg-primary-soft text-primary-soft-fg"
            )}
            aria-live="polite"
          >
            {upcoming
              ? t("product.nextTier", {
                  count: upcoming.unitsToGo,
                  price: formatMoney(upcoming.tier.unitPrice),
                })
              : t("product.bestTier")}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">{t("product.moqLong", { count: product.moq })}</Badge>
          <Badge tone="neutral">
            <Package aria-hidden="true" />
            {t("product.packSize", { count: product.packSize })}
          </Badge>
        </div>

        <AddToCart product={product} quantity={quantity} onQuantityChange={setQuantity} />
        {user && backordered > 0 && (
          <p className="-mt-2 text-xs text-warning">
            {t("product.backorderUnits", { count: backordered })}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <AddToListButton product={product} quantity={quantity} />
          <CompareToggle product={product} variant="button" />
          <Link
            to={quoteHref}
            className={buttonVariants({ variant: "ghost", className: "text-primary" })}
          >
            <FileText aria-hidden="true" />
            {t("product.requestQuote")}
          </Link>
        </div>
      </section>

      <BranchAvailability product={product} />
      <TrustBadges product={product} />
    </div>
  );
}
