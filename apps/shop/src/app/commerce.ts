import { configureCommerce, type CommerceSession } from "@nb/commerce/config";
import { CHANNEL_CATEGORIES, groupsFor } from "@nb/commerce/product";
import { searchProducts, shopCatalog } from "@/entities/product";
import { useCurrentCustomer } from "@/entities/customer";

/** Consumer prices are public: guests see them too. */
function useShopSession(): CommerceSession {
  const customer = useCurrentCustomer();
  return { userId: customer?.id ?? null, canSeePrices: true };
}

/** Connects the shared commerce components to the Shop catalogue and session. */
export function configureShopCommerce() {
  configureCommerce({
    catalog: shopCatalog,
    search: searchProducts,
    categoryGroups: groupsFor(CHANNEL_CATEGORIES.shop),
    useSession: useShopSession,
  });
}
