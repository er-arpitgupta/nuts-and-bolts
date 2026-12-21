import { readJson, safeStorage, STORAGE_PREFIX } from "@nb/platform/lib/persisted-store";
import { isLanguageCode } from "@nb/platform/i18n";
import { usePreferences } from "@nb/platform/preferences/store";
import { sellsCategory } from "@nb/commerce/product";
import type { CartTotals } from "@/entities/cart";
import { mergeNewItems, useListStore, type ListItem } from "@/entities/list";
import { useOrderStore, type Order, type OrderStatus } from "@/entities/order";
import {
  hashPassword,
  newUserRecord,
  normalizeEmail,
  useAccountsStore,
  type Address,
} from "@/entities/user";

/**
 * One-time import of data written by the previous version of the app (plain localStorage keys
 * "user-data", "orders", "language", "theme"). Accounts keep working with their old passwords
 * (now hashed); accounts without one must set a password through a reset. Order history is kept.
 * Carts are dropped because the old catalogue's product ids do not exist in the new one. The
 * legacy keys are removed afterwards.
 */

const LEGACY_KEYS = [
  "user-data",
  "login-info",
  "orders",
  "db-version",
  "plp-view",
  "language",
  "theme",
];

interface LegacyAddress {
  id?: string;
  name?: string;
  address?: string;
  city?: string;
  pincode?: string;
  phone?: string;
}

interface LegacyUser {
  name?: string;
  email?: string;
  password?: string | null;
  isActive?: boolean;
  isAdmin?: boolean;
  phone?: string;
  allAddresses?: LegacyAddress[];
}

interface LegacyOrder {
  orderNum?: string;
  status?: string;
  createdAt?: string;
  userEmail?: string;
  orderedBy?: string;
  cartItems?: Array<{
    id?: number;
    title?: string;
    image?: string;
    sku?: string;
    price?: number;
    quantity?: number;
    backordered?: number;
  }>;
  totals?: Partial<CartTotals> & { delivery?: number; discount?: number };
}

const toAddress = (legacy: LegacyAddress, index: number, userIndex: number): Address | null =>
  legacy?.address
    ? {
        id: `addr-legacy-${userIndex}-${index}`,
        label: "",
        name: String(legacy.name ?? "").trim(),
        company: "",
        line1: String(legacy.address).trim(),
        line2: "",
        city: String(legacy.city ?? "").trim(),
        region: "",
        postalCode: String(legacy.pincode ?? "").trim(),
        country: "",
        phone: String(legacy.phone ?? "").replace(/\D/g, ""),
      }
    : null;

const STATUS: Record<string, OrderStatus> = {
  Submitted: "processing",
  Cancelled: "cancelled",
  Closed: "delivered",
};

export function hasLegacyData(): boolean {
  return safeStorage.getItem("user-data") !== null || safeStorage.getItem("orders") !== null;
}

export async function migrateLegacyData(): Promise<void> {
  const legacyUsers = readJson<LegacyUser[]>("user-data");
  const legacyOrders = readJson<LegacyOrder[]>("orders");
  const language = readJson<string>("language");
  const theme = readJson<string>("theme");

  const { users, companies } = useAccountsStore.getState();
  const companyId = companies[0]?.id;
  if (Array.isArray(legacyUsers) && companyId) {
    const known = new Set(users.map((user) => user.email));
    const imported = await Promise.all(
      legacyUsers
        .filter((user) => user?.email && !known.has(normalizeEmail(user.email)))
        .map(async (user, userIndex) => {
          const addresses = (user.allAddresses ?? [])
            .map((item, index) => toAddress(item, index, userIndex))
            .filter((item): item is Address => item !== null);
          return newUserRecord({
            name: String(user.name ?? user.email),
            email: String(user.email),
            companyId,
            role: user.isAdmin ? "admin" : "buyer",
            isActive: user.isActive !== false,
            phone: String(user.phone ?? "").replace(/\D/g, ""),
            passwordHash: user.password ? await hashPassword(user.password) : null,
            addresses,
            defaultShippingId: addresses[0]?.id ?? null,
            defaultBillingId: addresses[0]?.id ?? null,
          });
        })
    );
    if (imported.length)
      useAccountsStore.setState((state) => ({ users: [...state.users, ...imported] }));
  }

  if (Array.isArray(legacyOrders)) {
    const accounts = useAccountsStore.getState().users;
    const migrated: Order[] = legacyOrders.flatMap((order, index) => {
      const owner = accounts.find((user) => user.email === normalizeEmail(order.userEmail));
      if (!owner || !order.orderNum) return [];
      const createdAt = order.createdAt ?? new Date(0).toISOString();
      const totals = order.totals ?? {};
      return [
        {
          id: `ord-legacy-${index}`,
          number: `LEG-${order.orderNum}`,
          companyId: owner.companyId,
          userId: owner.id,
          buyerName: owner.name,
          buyerEmail: owner.email,
          status: STATUS[order.status ?? ""] ?? "processing",
          createdAt,
          updatedAt: createdAt,
          // Product id 0 does not exist, so "Buy again" skips these legacy lines.
          lines: (order.cartItems ?? []).map((item) => ({
            productId: 0,
            sku: String(item.sku ?? ""),
            title: String(item.title ?? ""),
            thumbnail: String(item.image ?? ""),
            quantity: Number(item.quantity) || 1,
            unitPrice: Number(item.price) || 0,
            lineTotal: (Number(item.price) || 0) * (Number(item.quantity) || 1),
            backordered: Number(item.backordered) || 0,
            quoteNumber: null,
          })),
          totals: {
            // The trade store has no promo codes: a legacy discount is folded into the subtotal
            // so subtotal + shipping + tax still adds up to the total that was charged.
            subtotal: (totals.subtotal ?? 0) - (totals.discount ?? 0),
            tierSavings: 0,
            shipping: totals.shipping ?? totals.delivery ?? 0,
            tax: totals.tax ?? 0,
            total: totals.total ?? 0,
            units: (order.cartItems ?? []).reduce(
              (sum, item) => sum + (Number(item.quantity) || 0),
              0
            ),
          },
          shippingAddress: null,
          billingAddress: null,
          shippingMethod: "standard",
          pickupBranchId: null,
          requestedDeliveryDate: null,
          estimatedDelivery: null,
          paymentMethod: "account",
          poNumber: "",
          notes: "",
          approval: { required: false, limit: null, decidedBy: null, decidedAt: null, comment: "" },
          tracking: null,
          invoiceId: null,
          events: [{ at: createdAt, type: "placed", by: owner.name }],
        },
      ];
    });
    if (migrated.length)
      useOrderStore.setState((state) => ({ orders: [...state.orders, ...migrated] }));
  }

  const preferences = usePreferences.getState();
  if (isLanguageCode(language)) preferences.setLanguageCode(language);
  if (theme === "dark" || theme === "light") preferences.setTheme(theme);

  LEGACY_KEYS.forEach((key) => safeStorage.removeItem(key));
}

/** Name of the requisition list that replaces the old favourites. */
export const FAVOURITES_LIST_NAME = "Favourites";

type ListState = ReturnType<typeof useListStore.getState>;

/**
 * Favourites saved before they were folded into requisition lists (`favorites` in the stored
 * lists, per user id). Reading them also removes them from storage, so call it once at start-up,
 * before demo data may be re-seeded.
 */
export function takeLegacyFavorites(): Record<string, number[]> {
  const stored = readJson<{ state?: { favorites?: unknown } }>(`${STORAGE_PREFIX}lists`);
  const favorites = stored?.state?.favorites;
  const found: Record<string, number[]> = {};
  if (favorites && typeof favorites === "object") {
    for (const [userId, ids] of Object.entries(favorites as Record<string, unknown>)) {
      const valid = Array.isArray(ids)
        ? [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0)
        : [];
      if (valid.length) found[userId] = valid;
    }
  }
  // Drop the old field: the store persists `lists` only, and the next write leaves it out.
  if (favorites !== undefined)
    useListStore.setState((state) => {
      const { favorites: _legacy, ...rest } = state as ListState & { favorites?: unknown };
      return rest;
    }, true);
  return found;
}

/** What the cached catalogue knows about products (category and MOQ), when it is available. */
function cachedProducts(): Map<number, { category?: string; moq?: number }> {
  const cache = readJson<{ products?: Array<{ id: number; category?: string; moq?: number }> }>(
    `${STORAGE_PREFIX}catalog-cache`
  );
  return new Map((cache?.products ?? []).map((product) => [product.id, product]));
}

/**
 * Moves old favourites into a private requisition list called "Favourites" for each user (merged
 * into that list if it exists already). Products the trade catalogue no longer sells are left out
 * when the cached catalogue can tell; quantities start at the product's MOQ when known. Returns
 * the number of users whose favourites were moved.
 */
export function migrateFavorites(favorites: Record<string, number[]>): number {
  const entries = Object.entries(favorites);
  if (!entries.length) return 0;
  const known = cachedProducts();
  const sold = (id: number) => {
    const product = known.get(id);
    return product ? sellsCategory("trade", product.category ?? "") : known.size === 0;
  };
  const { users } = useAccountsStore.getState();
  let moved = 0;
  for (const [userId, ids] of entries) {
    const user = users.find((item) => item.id === userId);
    const items: ListItem[] = ids
      .filter(sold)
      .map((productId) => ({ productId, quantity: known.get(productId)?.moq ?? 1, note: "" }));
    if (!user || !items.length) continue;
    const store = useListStore.getState();
    const existing = store.lists.find(
      (list) => list.userId === userId && list.name === FAVOURITES_LIST_NAME
    );
    if (existing) store.setItems(existing.id, (current) => mergeNewItems(current, items));
    else
      store.createList(
        {
          userId,
          companyId: user.companyId,
          ownerName: user.name,
          name: FAVOURITES_LIST_NAME,
          description: "",
          shared: false,
        },
        items
      );
    moved += 1;
  }
  return moved;
}
