import { useCallback } from "react";
import { useI18n } from "@nb/platform/i18n";
import { toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import { cartActions, type CartItem } from "@/entities/cart";

/** Quantity changes and removal (with undo) for cart lines, tracked for analytics. */
export function useCartLineActions() {
  const { t } = useI18n();
  const setQuantity = useCallback((item: CartItem, quantity: number) => {
    const delta = quantity - item.line.quantity;
    if (!delta) return;
    cartActions.setQuantity(item.line.key, quantity, item.product);
    track(delta > 0 ? "add_to_cart" : "remove_from_cart", {
      productId: item.product.id,
      quantity: Math.abs(delta),
      price: item.unitPrice,
    });
  }, []);

  const remove = useCallback(
    (item: CartItem) => {
      const line = item.line;
      cartActions.remove(line.key);
      track("remove_from_cart", {
        productId: item.product.id,
        quantity: line.quantity,
        price: item.unitPrice,
      });
      toast.info(t("cart.removed"), {
        description: item.product.title,
        action: {
          label: t("cart.undo"),
          onClick: () => {
            cartActions.restore(line);
            track("add_to_cart", {
              productId: item.product.id,
              quantity: line.quantity,
              price: item.unitPrice,
              source: "undo",
            });
          },
        },
      });
    },
    [t]
  );

  return { setQuantity, remove };
}
