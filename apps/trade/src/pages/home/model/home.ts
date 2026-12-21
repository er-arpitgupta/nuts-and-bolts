import { byStock, categoryGroups, type CategoryGroup, type Product } from "@/entities/product";
import type { Order, OrderStatus } from "@/entities/order";
import type { Quote } from "@/entities/quote";

/** Home page selections (pure, unit-tested). */

/**
 * Splits the translated "Last order {number} · {date}" text into display lines: the label, the
 * order number, then the date. Works for any word order because it only relies on the "·" separator
 * and on the order number appearing in one of the two parts.
 */
export function lastOrderLines(text: string, number: string): string[] {
  const parts = text
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);
  const withNumber = parts.find((part) => part.includes(number));
  if (!withNumber) return parts;
  const label = withNumber.replace(number, "").replace(/\s+/g, " ").trim();
  const rest = parts.filter((part) => part !== withNumber);
  return [label, number, ...rest].filter(Boolean);
}

/** Best volume saving in percent: the top tier's unit price against the list (first-tier) price. */
export function bestSavingsPercent(product: Pick<Product, "price" | "tiers">): number {
  const best = product.tiers.at(-1)?.unitPrice ?? product.price;
  if (product.price <= 0) return 0;
  return Math.max(Math.round((1 - best / product.price) * 100), 0);
}

/** Products with the biggest volume-tier savings that can ship now, best stocked first. */
export function volumeDeals(products: readonly Product[], limit = 8): Product[] {
  return products
    .filter((product) => product.availability !== "out_of_stock")
    .map((product) => ({ product, savings: bestSavingsPercent(product) }))
    .sort(
      (a, b) =>
        b.savings - a.savings || byStock(a.product, b.product) || a.product.id - b.product.id
    )
    .slice(0, limit)
    .map((entry) => entry.product);
}

/** Orders that count as demand: rejected and cancelled orders never shipped. */
const DEMAND: ReadonlySet<OrderStatus> = new Set([
  "pending_approval",
  "processing",
  "shipped",
  "delivered",
]);

interface OrderStats {
  /** Number of orders the product appears in. */
  orders: number;
  units: number;
  /** ISO date of the latest of those orders. */
  lastOrderedAt: string;
}

type OrderInput = Pick<Order, "companyId" | "status" | "createdAt" | "lines">;

/** Per product: how many orders it appears in, the units ordered and when it was last ordered. */
export function orderStats(orders: readonly OrderInput[]): Map<number, OrderStats> {
  const stats = new Map<number, OrderStats>();
  for (const order of orders) {
    if (!DEMAND.has(order.status)) continue;
    const counted = new Set<number>();
    for (const line of order.lines) {
      const current = stats.get(line.productId) ?? { orders: 0, units: 0, lastOrderedAt: "" };
      stats.set(line.productId, {
        orders: current.orders + (counted.has(line.productId) ? 0 : 1),
        units: current.units + line.quantity,
        lastOrderedAt:
          order.createdAt > current.lastOrderedAt ? order.createdAt : current.lastOrderedAt,
      });
      counted.add(line.productId);
    }
  }
  return stats;
}

/**
 * "Frequently re-ordered by your company": the products in the company's orders, ordered most
 * often first, then by units, then by the latest order. Products no longer sold are skipped.
 */
export function frequentlyReordered(
  byId: ReadonlyMap<number, Product>,
  orders: readonly OrderInput[],
  companyId: string,
  limit = 8
): Product[] {
  const stats = orderStats(orders.filter((order) => order.companyId === companyId));
  return [...stats]
    .filter(([id]) => byId.has(id))
    .sort(
      ([idA, a], [idB, b]) =>
        b.orders - a.orders ||
        b.units - a.units ||
        b.lastOrderedAt.localeCompare(a.lastOrderedAt) ||
        idA - idB
    )
    .slice(0, limit)
    .map(([id]) => byId.get(id)!);
}

/**
 * Deterministic popularity: how many trade orders a product appears in weighs most; stock (capped
 * at 99 units) breaks ties, so well-stocked lines come first.
 */
export const popularityScore = (product: Pick<Product, "stock">, orders = 0) =>
  orders * 100 + Math.min(Math.max(product.stock, 0), 99);

/**
 * "Popular with trade buyers" (guests, and companies without orders yet): the most ordered products
 * across all trade customers that can ship now, skipping ids already shown elsewhere.
 */
export function popularWithTradeBuyers(
  products: readonly Product[],
  orders: readonly OrderInput[],
  limit = 8,
  exclude: ReadonlySet<number> = new Set()
): Product[] {
  const stats = orderStats(orders);
  return products
    .filter((product) => product.availability !== "out_of_stock" && !exclude.has(product.id))
    .map((product) => ({
      product,
      score: popularityScore(product, stats.get(product.id)?.orders),
    }))
    .sort((a, b) => b.score - a.score || a.product.id - b.product.id)
    .slice(0, limit)
    .map((entry) => entry.product);
}

export interface GroupSummary {
  group: CategoryGroup;
  count: number;
  /** Up to three well-stocked products for the card collage. */
  previews: Product[];
}

/** The storefront's category groups with their product counts and previews. */
export function groupSummaries(
  products: readonly Product[],
  groups: readonly CategoryGroup[] = categoryGroups()
): GroupSummary[] {
  return groups.map((group) => {
    const members = products.filter((product) => group.categories.includes(product.category));
    return {
      group,
      count: members.length,
      previews: [...members].sort((a, b) => byStock(a, b) || a.id - b.id).slice(0, 3),
    };
  });
}

export const groupHref = (group: Pick<CategoryGroup, "categories">) =>
  `/products?category=${group.categories.join(",")}`;

/** Largest volume-tier discount in the catalogue (for the hero). */
export const maxTierDiscount = (products: readonly Product[]) =>
  products.reduce((max, product) => Math.max(max, product.tiers.at(-1)?.discountPercent ?? 0), 0);

/** Recently viewed ids → products still in the catalogue, in viewing order. */
export const resolveProducts = (
  ids: readonly number[],
  byId: ReadonlyMap<number, Product>,
  limit = 8
): Product[] =>
  ids
    .map((id) => byId.get(id))
    .filter((product): product is Product => product !== undefined)
    .slice(0, limit);

/** Shortcuts for the signed-in welcome banner. */
export function welcomeSummary({
  userId,
  orders,
  quotes,
  now,
}: {
  userId: string;
  orders: readonly Order[];
  quotes: readonly Quote[];
  now: number;
}) {
  const lastOrder =
    [...orders]
      .filter((order) => order.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  const openQuotes = quotes.filter(
    (quote) =>
      quote.userId === userId &&
      (quote.status === "requested" ||
        (quote.status === "quoted" &&
          (!quote.validUntil || new Date(quote.validUntil).getTime() >= now)))
  ).length;
  return { lastOrder, openQuotes };
}
