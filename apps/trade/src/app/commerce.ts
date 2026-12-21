import { configureCommerce, type CommerceSession } from "@nb/commerce/config";
import { CHANNEL_CATEGORIES, groupsFor } from "@nb/commerce/product";
import { searchProducts, tradeCatalog } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";

/** B2B prices are account-specific: guests see "Sign in for price". */
function useTradeSession(): CommerceSession {
  const user = useCurrentUser();
  return { userId: user?.id ?? null, canSeePrices: Boolean(user) };
}

/** Connects the shared commerce components to the trade catalogue and session. */
export function configureTradeCommerce() {
  configureCommerce({
    catalog: tradeCatalog,
    search: searchProducts,
    // The trade channel's categories only (no fashion, beauty or vehicles).
    categoryGroups: groupsFor(CHANNEL_CATEGORIES.trade),
    useSession: useTradeSession,
  });
}
