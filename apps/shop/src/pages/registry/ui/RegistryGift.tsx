import { Link } from "react-router";
import { CheckCircle2, Gift, ShoppingBag } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import { Badge, Button, Progress, buttonVariants, toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import { cartActions, maxQuantityFor } from "@/entities/cart";
import {
  ProductImage,
  ProductPrice,
  productPath,
  useColorLabel,
  variantLabel,
  type RetailProduct,
} from "@/entities/product";
import {
  remainingOf,
  useRegistryStore,
  type Registry,
  type RegistryItem,
} from "@/entities/registry";

/** A gift on a registry: what's still needed and a "buy as a gift" button for guests. */
export function RegistryGift({
  registry,
  item,
  product,
}: {
  registry: Registry;
  item: RegistryItem;
  product: RetailProduct | undefined;
}) {
  const { t } = useI18n();
  const colorLabel = useColorLabel();
  const bump = useUiStore((state) => state.bumpCart);
  const remaining = remainingOf(item);
  const done = remaining === 0;

  if (!product)
    return (
      <li className="flex flex-col gap-3 rounded-2xl border border-dashed border-border-strong p-4 text-sm text-fg-muted">
        {t("registry.detail.unavailable")}
      </li>
    );

  const variant = item.variantId
    ? (product.variants.find((candidate) => candidate.id === item.variantId) ?? null)
    : null;
  const needsOptions = product.variants.length > 0 && !variant;
  const soldOut = !needsOptions && maxQuantityFor(product, item.variantId) === 0;

  const buy = () => {
    cartActions.add(product, { variantId: item.variantId, quantity: 1 });
    bump();
    useRegistryStore.getState().recordPurchase(registry.id, item.key, 1);
    track("add_to_cart", {
      productId: product.id,
      quantity: 1,
      price: product.price,
      source: "registry",
      registryId: registry.id,
    });
    toast.success(t("registry.detail.added"), {
      description: t("registry.detail.addedBody"),
      action: { label: t("card.viewCart"), onClick: openCart },
    });
  };

  return (
    <li
      className={cn(
        "flex animate-fade-up flex-col gap-3 rounded-2xl border bg-surface p-4 shadow-card",
        done ? "border-success/40" : "border-border"
      )}
    >
      <div className="relative">
        <ProductImage product={product} />
        {done && (
          <Badge tone="success" className="absolute start-2 top-2 bg-surface">
            <CheckCircle2 aria-hidden="true" />
            {t("registry.detail.fullyBought")}
          </Badge>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-sm leading-5 font-medium text-fg">
          <Link
            to={productPath(product)}
            className="line-clamp-2 hover:text-primary hover:underline"
          >
            {product.title}
          </Link>
        </h3>
        {variant && <p className="text-xs text-fg-subtle">{variantLabel(variant, colorLabel)}</p>}
        <ProductPrice product={product} size="sm" />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-fg-muted">
          <span>{t("registry.detail.wanted", { count: item.wanted })}</span>
          <span className="tabular-nums">
            {t("registry.detail.bought", { purchased: item.purchased, wanted: item.wanted })}
          </span>
        </div>
        <Progress
          value={item.purchased}
          max={item.wanted}
          tone="success"
          label={t("registry.detail.bought", { purchased: item.purchased, wanted: item.wanted })}
          className="h-1.5"
        />
      </div>
      {needsOptions ? (
        <Link
          to={productPath(product)}
          className={buttonVariants({ variant: "secondary", size: "sm", className: "w-full" })}
        >
          {t("registry.detail.choose")}
        </Link>
      ) : (
        <Button
          size="sm"
          className="w-full"
          disabled={done || soldOut}
          icon={done ? <Gift aria-hidden="true" /> : <ShoppingBag aria-hidden="true" />}
          aria-label={
            done || soldOut ? undefined : t("registry.detail.buyNamed", { name: product.title })
          }
          onClick={buy}
        >
          {done
            ? t("registry.detail.fullyBought")
            : soldOut
              ? t("registry.detail.soldOut")
              : t("registry.detail.buy")}
        </Button>
      )}
    </li>
  );
}
