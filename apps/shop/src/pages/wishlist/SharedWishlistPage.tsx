import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { Heart, ShoppingBag } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import {
  Button,
  EmptyState,
  PageContainer,
  PageHeader,
  Skeleton,
  buttonVariants,
  toast,
} from "@nb/ui";
import { track } from "@/entities/analytics";
import { cartActions, maxQuantityFor } from "@/entities/cart";
import { useCatalog } from "@/entities/product";
import { parseWishlistShareId, useWishlistStore } from "@/entities/wishlist";
import { ProductCard } from "@/widgets/product-card/ProductCard";

export default function SharedWishlistPage() {
  const { t } = useI18n();
  const { shareId = "" } = useParams();
  usePageMeta({ title: t("wishlist.shared.title"), noIndex: true });
  const catalog = useCatalog();
  const bump = useUiStore((state) => state.bumpCart);
  const ids = useMemo(() => parseWishlistShareId(shareId), [shareId]);
  const products = ids.flatMap((id) => {
    const product = catalog.byId.get(id);
    return product ? [product] : [];
  });
  const addable = products.filter(
    (product) =>
      !product.variants.length && !product.ageRestricted && maxQuantityFor(product, null) > 0
  );

  const addAll = () => {
    for (const product of addable) {
      cartActions.add(product, { quantity: 1 });
      track("add_to_cart", {
        productId: product.id,
        quantity: 1,
        price: product.price,
        source: "shared_wishlist",
      });
    }
    bump();
    toast.success(t("wishlist.shared.added", { count: addable.length }), {
      action: { label: t("cart.viewCart"), onClick: openCart },
    });
  };

  const saveAll = () => {
    for (const product of products)
      useWishlistStore
        .getState()
        .add({ productId: product.id, variantId: null, priceAtAdd: product.price });
    toast.success(t("wishlist.shared.saved"));
  };

  return (
    <PageContainer>
      <PageHeader
        title={t("wishlist.shared.title")}
        description={
          products.length ? t("wishlist.shared.description", { count: products.length }) : undefined
        }
        actions={
          products.length > 0 && (
            <>
              {addable.length > 0 && (
                <Button icon={<ShoppingBag aria-hidden="true" />} onClick={addAll}>
                  {t("wishlist.shared.addAll")}
                </Button>
              )}
              <Button variant="secondary" icon={<Heart aria-hidden="true" />} onClick={saveAll}>
                {t("wishlist.shared.saveAll")}
              </Button>
            </>
          )
        }
      />
      {catalog.isPending && !products.length && ids.length > 0 ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" aria-busy="true">
          {ids.map((id) => (
            <li key={id}>
              <Skeleton className="aspect-[3/4] rounded-2xl" />
            </li>
          ))}
        </ul>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Heart />}
          title={t("wishlist.shared.empty")}
          action={
            <Link to="/products" className={buttonVariants({})}>
              {t("wishlist.browse")}
            </Link>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} className="h-full" />
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
