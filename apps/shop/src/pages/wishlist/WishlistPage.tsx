import { useState } from "react";
import { Link } from "react-router";
import { Heart, Share2, ShoppingBag, Trash2, TrendingDown } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PageContainer,
  PageHeader,
  Skeleton,
  buttonVariants,
  toast,
} from "@nb/ui";
import { track } from "@/entities/analytics";
import { cartActions, maxQuantityFor } from "@/entities/cart";
import { useCurrentCustomer } from "@/entities/customer";
import {
  ProductImage,
  productPath,
  useCatalog,
  useColorLabel,
  useLivePrice,
  variantLabel,
  type RetailProduct,
} from "@/entities/product";
import { useWishlistStore, wishlistShareId, type WishlistItem } from "@/entities/wishlist";
import { LinePrice } from "@/features/cart-pricing/LinePrice";
import { OptionsDialog } from "./ui/OptionsDialog";
import { ShareDialog } from "./ui/ShareDialog";

function WishlistCard({
  item,
  product,
  onChooseOptions,
}: {
  item: WishlistItem;
  product: RetailProduct;
  onChooseOptions: (product: RetailProduct, item: WishlistItem) => void;
}) {
  const { t, formatMoney, formatDate } = useI18n();
  const colorLabel = useColorLabel();
  const bump = useUiStore((state) => state.bumpCart);
  const { price, compareAt } = useLivePrice(product);
  const dropped = price < item.priceAtAdd - 0.009;
  const variant = product.variants.find((candidate) => candidate.id === item.variantId) ?? null;
  const needsOptions = product.variants.length > 0 && !variant;
  const max = maxQuantityFor(product, item.variantId);
  const soldOut = !needsOptions && max <= 0;

  const move = () => {
    if (needsOptions) return onChooseOptions(product, item);
    cartActions.add(product, { variantId: item.variantId, quantity: 1 });
    useWishlistStore.getState().remove(product.id);
    bump();
    track("add_to_cart", { productId: product.id, quantity: 1, price, source: "wishlist" });
    toast.success(t("wishlist.moved"), {
      description: product.title,
      action: { label: t("cart.viewCart"), onClick: openCart },
    });
  };

  return (
    <li>
      <Card className="flex h-full animate-fade-up flex-col gap-3 p-4">
        <Link to={productPath(product)} className="relative block" tabIndex={-1} aria-hidden="true">
          <ProductImage product={product} />
          {dropped && (
            <Badge tone="success" className="absolute start-2 top-2">
              <TrendingDown aria-hidden="true" />
              {t("wishlist.priceDropBadge")}
            </Badge>
          )}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Link
            to={productPath(product)}
            className="line-clamp-2 font-medium text-fg hover:text-primary hover:underline"
          >
            {product.title}
          </Link>
          {variant && <p className="text-xs text-fg-subtle">{variantLabel(variant, colorLabel)}</p>}
          <LinePrice amount={price} compareAt={compareAt} className="justify-start" />
          {dropped && (
            <p className="text-xs font-medium text-success">
              {t("wishlist.priceDrop", { price: formatMoney(item.priceAtAdd) })}
            </p>
          )}
          <p className="text-xs text-fg-subtle">
            {t("wishlist.savedOn", { date: formatDate(item.addedAt) })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {product.ageRestricted ? (
            <Link
              to={productPath(product)}
              className={buttonVariants({ size: "sm", className: "flex-1" })}
            >
              {t("card.chooseOptions")}
            </Link>
          ) : (
            <Button
              size="sm"
              className="flex-1"
              disabled={soldOut}
              icon={soldOut ? undefined : <ShoppingBag aria-hidden="true" />}
              onClick={move}
              aria-label={
                soldOut
                  ? undefined
                  : t(needsOptions ? "wishlist.chooseNamed" : "wishlist.moveNamed", {
                      name: product.title,
                    })
              }
            >
              {soldOut
                ? t("card.soldOut")
                : needsOptions
                  ? t("card.chooseOptions")
                  : t("wishlist.moveToCart")}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => {
              useWishlistStore.getState().remove(product.id);
              toast.info(t("card.wishlistRemoved"), { description: product.title });
            }}
            aria-label={t("card.wishlistRemove", { name: product.title })}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </Card>
    </li>
  );
}

export default function WishlistPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t("wishlist.title"),
    description: t("wishlist.metaDescription"),
    noIndex: true,
  });
  const customer = useCurrentCustomer();
  const items = useWishlistStore((state) => state.items);
  const catalog = useCatalog();
  const bump = useUiStore((state) => state.bumpCart);
  const [sharing, setSharing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [choosing, setChoosing] = useState<{ product: RetailProduct; item: WishlistItem } | null>(
    null
  );
  const rows = items.flatMap((item) => {
    const product = catalog.byId.get(item.productId);
    return product ? [{ item, product }] : [];
  });

  const header = (
    <PageHeader
      title={t("wishlist.title")}
      description={t("wishlist.count", { count: items.length })}
      breadcrumbs={[{ label: t("common.home"), to: "/" }, { label: t("wishlist.title") }]}
      actions={
        items.length > 0 && (
          <>
            <Button
              variant="secondary"
              icon={<Share2 aria-hidden="true" />}
              onClick={() => setSharing(true)}
            >
              {t("wishlist.share")}
            </Button>
            <Button
              variant="ghost"
              icon={<Trash2 aria-hidden="true" />}
              onClick={() => setClearing(true)}
            >
              {t("wishlist.clear")}
            </Button>
          </>
        )
      }
    />
  );

  return (
    <PageContainer>
      {header}
      {!customer && items.length > 0 && (
        <p className="-mt-3 mb-5 text-sm text-fg-muted">
          <Trans
            k="wishlist.signInHint"
            tags={{
              login: (children) => (
                <Link
                  to="/login?redirect=%2Fwishlist"
                  className="font-medium text-primary hover:underline"
                >
                  {children}
                </Link>
              ),
            }}
          />
        </p>
      )}
      {items.length === 0 ? (
        <EmptyState
          icon={<Heart />}
          title={t("wishlist.emptyTitle")}
          description={t("wishlist.emptyBody")}
          action={
            <Link to="/products" className={buttonVariants({})}>
              {t("wishlist.browse")}
            </Link>
          }
        />
      ) : catalog.isPending && rows.length === 0 ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" aria-busy="true">
          {items.map((item) => (
            <li key={item.productId}>
              <Skeleton className="aspect-[3/4] rounded-2xl" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {rows.map(({ item, product }) => (
            <WishlistCard
              key={item.productId}
              item={item}
              product={product}
              onChooseOptions={(chosen, entry) => setChoosing({ product: chosen, item: entry })}
            />
          ))}
        </ul>
      )}

      <ShareDialog
        open={sharing}
        onClose={() => setSharing(false)}
        path={`/wishlist/shared/${wishlistShareId(items)}`}
        key={wishlistShareId(items)}
      />
      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        onConfirm={() => {
          useWishlistStore.getState().clear();
          setClearing(false);
          toast.info(t("wishlist.cleared"));
        }}
        title={t("wishlist.clearTitle")}
        description={t("wishlist.clearBody", { count: items.length })}
        confirmLabel={t("wishlist.clear")}
      />
      {choosing && (
        <OptionsDialog
          key={choosing.product.id}
          open
          product={choosing.product}
          initialVariantId={choosing.item.variantId}
          onClose={() => setChoosing(null)}
          onAdd={(variantId) => {
            cartActions.add(choosing.product, { variantId, quantity: 1 });
            useWishlistStore.getState().remove(choosing.product.id);
            bump();
            track("add_to_cart", {
              productId: choosing.product.id,
              quantity: 1,
              source: "wishlist",
            });
            toast.success(t("wishlist.moved"), {
              description: choosing.product.title,
              action: { label: t("cart.viewCart"), onClick: openCart },
            });
            setChoosing(null);
          }}
        />
      )}
    </PageContainer>
  );
}
