import { useCallback } from "react";
import { useI18n } from "@nb/platform/i18n";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import { toast } from "@nb/ui";
import { cartActions } from "@/entities/cart";
import { reorderLines, type Order } from "@/entities/order";
import { useCatalog } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";

/**
 * "Buy again": puts an order's products back in the cart at today's prices. Products that are no
 * longer in the catalogue are skipped and reported.
 */
export function useBuyAgain() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const { status, byId, products } = useCatalog();

  return useCallback(
    (order: Order, { openDrawer = false }: { openDrawer?: boolean } = {}) => {
      if (!user) return;
      if (status !== "success") {
        toast.info(t("orders.buyAgain.loading"));
        return;
      }
      const lines = reorderLines(order);
      const available = lines.filter((line) => byId.has(line.productId));
      if (!available.length) {
        toast.error(t("orders.buyAgain.none"));
        return;
      }
      cartActions.merge(user.id, available, products);
      useUiStore.getState().bumpCart();
      const skipped = lines.length - available.length;
      toast.success(t("orders.buyAgain.added", { count: available.length }), {
        description: skipped ? t("orders.buyAgain.skipped", { count: skipped }) : undefined,
        action: openDrawer ? undefined : { label: t("orders.viewCart"), onClick: openCart },
      });
      if (openDrawer) openCart();
    },
    [user, status, byId, products, t]
  );
}
