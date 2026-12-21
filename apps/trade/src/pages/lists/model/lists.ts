import { fromCents, toCents } from "@nb/platform/lib/money";
import { unitPriceFor, type Product } from "@/entities/product";
import type { ListItem, RequisitionList } from "@/entities/list";

export const LIST_DESCRIPTION_MAX = 240;
export const LIST_SCOPES = ["", "mine", "team"] as const;
export type ListScope = (typeof LIST_SCOPES)[number];

export interface ListSummary {
  list: RequisitionList;
  /** Product lines in the list. */
  lines: number;
  units: number;
  /** Estimated value at today's tier prices (unknown products are skipped). */
  total: number;
  /** Lines whose product is not in the catalogue (e.g. discontinued or still loading). */
  missing: number;
}

export function lineTotal(product: Pick<Product, "tiers" | "price">, quantity: number): number {
  return fromCents(toCents(unitPriceFor(product, quantity)) * quantity);
}

export function summarizeList(
  list: RequisitionList,
  byId: ReadonlyMap<number, Product>
): ListSummary {
  let cents = 0;
  let units = 0;
  let missing = 0;
  for (const item of list.items) {
    units += item.quantity;
    const product = byId.get(item.productId);
    if (!product) {
      missing += 1;
      continue;
    }
    cents += toCents(lineTotal(product, item.quantity));
  }
  return { list, lines: list.items.length, units, total: fromCents(cents), missing };
}

/** Whether a list belongs in the "mine" / "team" (shared by colleagues) scope. */
export function inScope(list: RequisitionList, userId: string, scope: ListScope): boolean {
  if (scope === "mine") return list.userId === userId;
  if (scope === "team") return list.userId !== userId;
  return true;
}

export const updateItem = (
  items: ListItem[],
  productId: number,
  patch: Partial<ListItem>
): ListItem[] => items.map((item) => (item.productId === productId ? { ...item, ...patch } : item));

interface CsvHeaders {
  sku: string;
  product: string;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
  note: string;
}

/** Rows for a CSV export (header first); prices in USD with two decimals. */
export function listCsvRows(
  list: RequisitionList,
  byId: ReadonlyMap<number, Product>,
  headers: CsvHeaders
): string[][] {
  const rows = list.items.map((item) => {
    const product = byId.get(item.productId);
    const unit = product ? unitPriceFor(product, item.quantity) : null;
    return [
      product?.sku ?? String(item.productId),
      product?.title ?? "",
      String(item.quantity),
      unit === null ? "" : unit.toFixed(2),
      product ? lineTotal(product, item.quantity).toFixed(2) : "",
      item.note,
    ];
  });
  return [
    [
      headers.sku,
      headers.product,
      headers.quantity,
      headers.unitPrice,
      headers.lineTotal,
      headers.note,
    ],
    ...rows,
  ];
}
