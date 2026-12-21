import { stockAtBranch } from "@nb/commerce/location";
import type { CartItem } from "@/entities/cart";
import { stockFor } from "@/entities/product";

/** Items a branch can't hand out from its own stock (they are transferred first). */
export const missingAtBranch = (items: readonly CartItem[], branchId: string) =>
  items.filter(
    (item) =>
      stockAtBranch(item.product.id, stockFor(item.product, item.line.variantId), branchId) <
      item.line.quantity
  ).length;
