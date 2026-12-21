import { useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, ListChecks, ShoppingCart, Trash2, Zap } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageContainer,
  PageHeader,
  Skeleton,
  buttonVariants,
  toast,
} from "@nb/ui";
import { useCart, useCartStore, type CartItem } from "@/entities/cart";
import { needsApproval } from "@/entities/order";
import { useCatalog } from "@/entities/product";
import { useCurrentCompany, useCurrentUser } from "@/entities/user";
import { SaveAsListDialog } from "@/features/lists/SaveAsListDialog";
import { restoreLine } from "./model/cart-page";
import { CartLineItem } from "./ui/CartLineItem";
import { CartSummary } from "./ui/CartSummary";

export default function CartPage() {
  const { t, formatDate } = useI18n();
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const cart = useCart();
  const catalog = useCatalog();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [listName, setListName] = useState<string | null>(null);
  usePageMeta({ title: t("cart.title"), noIndex: true });

  const header = (
    <PageHeader
      title={t("cart.title")}
      description={t("cart.description")}
      breadcrumbs={[{ label: t("nav.home"), to: "/" }, { label: t("cart.title") }]}
      badge={
        cart.lines.length > 0 ? (
          <Badge tone="primary">{t("common.items", { count: cart.lines.length })}</Badge>
        ) : undefined
      }
      actions={
        cart.items.length > 0 && (
          <Button
            variant="ghost"
            icon={<Trash2 aria-hidden="true" />}
            onClick={() => setConfirmClear(true)}
          >
            {t("cart.clear")}
          </Button>
        )
      }
    />
  );

  if (!user) return null;

  if (cart.isEmpty) {
    return (
      <PageContainer>
        {header}
        <EmptyState
          icon={<ShoppingCart />}
          title={t("cart.empty")}
          description={t("cart.emptyBody")}
          action={
            <>
              <Link to="/products" className={buttonVariants({})}>
                {t("cart.startShopping")}
              </Link>
              <Link to="/quick-order" className={buttonVariants({ variant: "secondary" })}>
                <Zap aria-hidden="true" />
                {t("nav.quickOrder")}
              </Link>
              <Link to="/account/lists" className={buttonVariants({ variant: "secondary" })}>
                <ListChecks aria-hidden="true" />
                {t("nav.lists")}
              </Link>
            </>
          }
        />
      </PageContainer>
    );
  }

  if (catalog.isError) {
    return (
      <PageContainer>
        {header}
        <ErrorState onRetry={() => void catalog.refetch()} />
      </PageContainer>
    );
  }

  if (catalog.isPending) {
    return (
      <PageContainer aria-busy="true">
        {header}
        <p className="sr-only" role="status">
          {t("cart.loading")}
        </p>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
          <Card className="divide-y divide-border">
            {cart.lines.map((line) => (
              <div key={line.productId} className="flex gap-4 p-5">
                <Skeleton className="size-20 shrink-0 rounded-xl sm:size-24" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/4" />
                  <Skeleton className="mt-2 h-10 w-36" />
                </div>
              </div>
            ))}
          </Card>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </PageContainer>
    );
  }

  const remove = (item: CartItem) => {
    const lines = useCartStore.getState().carts[user.id] ?? [];
    const index = lines.findIndex((line) => line.productId === item.product.id);
    const removed = lines[index];
    cart.remove(item.product.id);
    headingRef.current?.focus();
    if (!removed) return;
    toast.success(t("cart.removed", { name: item.product.title }), {
      action: {
        label: t("cart.undo"),
        onClick: () => {
          useCartStore
            .getState()
            .setLines(user.id, (current) => restoreLine(current, removed, index));
          toast.info(t("cart.restored", { name: item.product.title }));
        },
      },
    });
  };

  const clear = () => {
    cart.clear();
    setConfirmClear(false);
    toast.success(t("cart.cleared"));
  };

  const listItems = cart.items.map((item) => ({
    productId: item.product.id,
    quantity: item.quantity,
  }));

  return (
    <PageContainer>
      {header}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <section aria-labelledby="cart-items-heading" className="flex min-w-0 flex-col gap-4">
          <h2 id="cart-items-heading" ref={headingRef} tabIndex={-1} className="sr-only">
            {t("cart.itemsHeading")}
          </h2>
          {cart.unresolved > 0 && (
            <Alert tone="warning">{t("cart.unavailable", { count: cart.unresolved })}</Alert>
          )}
          <Card>
            <ul className="divide-y divide-border">
              {cart.items.map((item) => (
                <CartLineItem
                  key={item.product.id}
                  item={item}
                  onQuantityChange={(quantity) => cart.setQuantity(item.product, quantity)}
                  onRemove={() => remove(item)}
                />
              ))}
            </ul>
          </Card>
          <Link to="/products" className={buttonVariants({ variant: "ghost", className: "w-max" })}>
            <ArrowLeft className="flip-rtl" aria-hidden="true" />
            {t("cart.continueShopping")}
          </Link>
        </section>

        <aside aria-label={t("cart.summary")}>
          <CartSummary
            totals={cart.totals}
            taxExempt={Boolean(company?.taxExempt)}
            approvalLimit={needsApproval(user, cart.totals.total) ? user.orderLimit : null}
            onSaveAsList={() =>
              setListName(t("cart.saveList.defaultName", { date: formatDate(new Date()) }))
            }
          />
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={clear}
        title={t("cart.clearConfirmTitle")}
        description={t("cart.clearConfirmBody")}
        confirmLabel={t("cart.clear")}
      />
      <SaveAsListDialog
        open={listName !== null}
        onClose={() => setListName(null)}
        items={listItems}
        defaultName={listName ?? ""}
      />
    </PageContainer>
  );
}
