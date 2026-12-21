import { Link } from "react-router";
import { ArrowRight, PackageSearch, Trash2, Truck, Zap } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useUiStore } from "@nb/platform/model/ui-store";
import { Badge, Button, Dialog, Money, Progress, QuantityStepper, buttonVariants } from "@nb/ui";
import { FREE_SHIPPING_THRESHOLD, useCart } from "@/entities/cart";
import { MAX_LINE_QTY, ProductImage, normalizeQuantity, productPath } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";

/** Slide-over cart opened from the header and after "Add to cart". */
export function CartDrawer() {
  const { t, formatMoney } = useI18n();
  const open = useUiStore((state) => state.cartOpen);
  const set = useUiStore((state) => state.set);
  const user = useCurrentUser();
  const cart = useCart();
  const close = () => set({ cartOpen: false });
  if (!user) return null;

  const toFreeShipping = Math.max(FREE_SHIPPING_THRESHOLD - cart.totals.subtotal, 0);

  return (
    <Dialog
      open={open}
      onClose={close}
      variant="drawer-end"
      title={t("cart.drawerTitle")}
      description={cart.items.length ? t("common.units", { count: cart.totals.units }) : undefined}
      bodyClassName="px-0 py-0"
      footer={
        cart.items.length > 0 && (
          <div className="flex w-full flex-col gap-3">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-fg-muted">{t("cart.subtotal")}</span>
              <Money value={cart.totals.subtotal} className="text-lg font-semibold" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/cart" onClick={close} className={buttonVariants({ variant: "secondary" })}>
                {t("cart.viewCart")}
              </Link>
              <Link to="/checkout" onClick={close} className={buttonVariants({})}>
                {t("cart.checkout")}
                <ArrowRight className="flip-rtl" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )
      }
    >
      {cart.items.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary-soft-fg">
            <PackageSearch className="size-6" aria-hidden="true" />
          </span>
          <p className="font-semibold text-fg">{t("cart.empty")}</p>
          <p className="text-sm text-fg-muted">{t("cart.emptyBody")}</p>
          <div className="mt-2 flex gap-2">
            <Link to="/products" onClick={close} className={buttonVariants({})}>
              {t("cart.startShopping")}
            </Link>
            <Link
              to="/quick-order"
              onClick={close}
              className={buttonVariants({ variant: "secondary" })}
            >
              <Zap aria-hidden="true" />
              {t("nav.quickOrder")}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="border-b border-border bg-surface-2/60 px-5 py-3">
            <p className="mb-2 flex items-center gap-2 text-xs font-medium text-fg-muted">
              <Truck className="size-4" aria-hidden="true" />
              {toFreeShipping > 0
                ? t("cart.freeShippingProgress", { amount: formatMoney(toFreeShipping) })
                : t("cart.freeShippingReached")}
            </p>
            <Progress
              value={FREE_SHIPPING_THRESHOLD - toFreeShipping}
              max={FREE_SHIPPING_THRESHOLD}
              tone={toFreeShipping > 0 ? "primary" : "success"}
              label={t("cart.freeShippingReached")}
            />
          </div>
          <ul className="divide-y divide-border">
            {cart.items.map((item) => (
              <li key={item.product.id} className="flex animate-fade-in gap-3 px-5 py-4">
                <Link to={productPath(item.product)} onClick={close} className="w-16 shrink-0">
                  <ProductImage product={item.product} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Link
                    to={productPath(item.product)}
                    onClick={close}
                    className="line-clamp-2 text-sm font-medium text-fg hover:text-primary"
                  >
                    {item.product.title}
                  </Link>
                  <p className="text-xs text-fg-subtle">
                    <span className="font-mono">{item.product.sku}</span> ·{" "}
                    <Money value={item.unitPrice} /> {t("product.perUnit")}
                  </p>
                  {item.quote && (
                    <Badge tone="primary">
                      {t("cart.quoted", { quote: item.quote.quoteNumber })}
                    </Badge>
                  )}
                  <div className="mt-1 flex items-center justify-between gap-2">
                    {item.quote ? (
                      <span className="text-sm text-fg-muted">
                        {t("common.units", { count: item.quantity })}
                      </span>
                    ) : (
                      <QuantityStepper
                        size="sm"
                        value={item.quantity}
                        min={item.product.moq}
                        step={item.product.packSize}
                        max={MAX_LINE_QTY}
                        normalize={(raw) => normalizeQuantity(item.product, raw)}
                        onChange={(quantity) => cart.setQuantity(item.product, quantity)}
                        label={t("common.quantityFor", { name: item.product.title })}
                      />
                    )}
                    <div className="flex items-center gap-1">
                      <Money value={item.lineTotal} className="text-sm font-semibold" />
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => cart.remove(item.product.id)}
                        aria-label={t("cart.remove", { name: item.product.title })}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
}
