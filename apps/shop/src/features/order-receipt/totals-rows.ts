import type { I18n } from "@nb/platform/i18n";
import { deliveryParts } from "@/entities/cart";
import type { Order } from "@/entities/order";

/**
 * Totals rows of a placed order (labels translated, amounts formatted), shared by the order
 * screens and the printable receipt. The total itself is shown separately.
 */
export function receiptTotals(order: Order, { t, formatMoney }: Pick<I18n, "t" | "formatMoney">) {
  const { delivery, codFee } = deliveryParts(order.totals, order.payment.method === "cod");
  const rows: Array<{ label: string; value: string }> = [
    { label: t("orders.totals.subtotal"), value: formatMoney(order.totals.subtotal) },
  ];
  if (order.totals.discount > 0)
    rows.push({
      label: t("orders.totals.discount"),
      value: `−${formatMoney(order.totals.discount)}`,
    });
  rows.push({
    label: t(`orders.fulfilment.${order.fulfilment.method}`),
    value: delivery > 0 ? formatMoney(delivery) : t("common.free"),
  });
  if (codFee > 0) rows.push({ label: t("orders.totals.codFee"), value: formatMoney(codFee) });
  if (order.totals.giftWrap > 0)
    rows.push({ label: t("orders.totals.giftWrap"), value: formatMoney(order.totals.giftWrap) });
  rows.push({ label: t("orders.totals.tax"), value: formatMoney(order.totals.tax) });
  if (order.totals.points > 0)
    rows.push({ label: t("orders.totals.points"), value: `−${formatMoney(order.totals.points)}` });
  if (order.totals.giftCards > 0)
    rows.push({
      label: t("orders.totals.giftCards"),
      value: `−${formatMoney(order.totals.giftCards)}`,
    });
  return rows;
}
