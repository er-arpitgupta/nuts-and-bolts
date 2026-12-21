import type { I18n } from "@nb/platform/i18n";
import { downloadText } from "@nb/platform/lib/download";
import { countryName, formatAddress } from "@nb/commerce/account";
import { findBranch, formatBranchAddress } from "@nb/commerce/location";
import type { Order } from "@/entities/order";
import { receiptTotals } from "./totals-rows";

/**
 * Printable receipt of an order as a standalone HTML document (download or print). Loaded on
 * demand by the receipt buttons.
 */

type Text = Pick<I18n, "t" | "formatMoney" | "formatDate" | "locale" | "dir" | "language">;

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function receiptHtml(
  order: Order,
  text: Text,
  { storeName, supportEmail }: { storeName: string; supportEmail: string }
): string {
  const { t, formatMoney, formatDate, locale } = text;
  const branch = findBranch(order.fulfilment.storeId);
  const address = order.shippingAddress
    ? escapeHtml(
        formatAddress({
          ...order.shippingAddress,
          country: countryName(order.shippingAddress.country, locale),
        })
      )
    : "";
  const lines = order.lines
    .map(
      (line) => `<tr>
        <td>${escapeHtml(line.title)}${line.variantLabel ? `<br><small>${escapeHtml(line.variantLabel)}</small>` : ""}${line.gift ? `<br><small>${escapeHtml(t("orders.line.gift"))}</small>` : ""}</td>
        <td class="num">${line.quantity}</td>
        <td class="num">${escapeHtml(formatMoney(line.unitPrice))}</td>
        <td class="num">${escapeHtml(formatMoney(line.unitPrice * line.quantity))}</td>
      </tr>`
    )
    .join("");
  const totals = receiptTotals(order, text)
    .map(
      (row) =>
        `<tr><td colspan="3">${escapeHtml(row.label)}</td><td class="num">${escapeHtml(row.value)}</td></tr>`
    )
    .join("");
  const method = t(`payments.method.${order.payment.method}`);
  const fulfilment = branch
    ? `<h2>${escapeHtml(t("orders.detail.pickupAt"))}</h2><p>${escapeHtml(branch.name)}<br>${escapeHtml(formatBranchAddress(branch))}</p>`
    : address
      ? `<h2>${escapeHtml(t("orders.detail.shipTo"))}</h2><p>${escapeHtml(order.shippingAddress?.name)}<br>${address}</p>`
      : "";

  return `<!doctype html>
<html lang="${escapeHtml(text.language)}" dir="${escapeHtml(text.dir)}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(t("checkout.receipt.title"))} ${escapeHtml(order.number)}</title>
<style>
  body { font: 14px/1.5 system-ui, sans-serif; color: #111; max-width: 720px; margin: 32px auto; padding: 0 16px; }
  h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 13px; text-transform: uppercase; color: #555; margin: 24px 0 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; } th, td { padding: 8px 4px; border-bottom: 1px solid #ddd; text-align: start; vertical-align: top; }
  .num { text-align: end; white-space: nowrap; } tfoot td { border: 0; } .total td { font-weight: 700; font-size: 16px; border-top: 2px solid #111; }
  small { color: #555; } footer { margin-top: 32px; color: #555; font-size: 12px; }
</style>
</head>
<body>
<header><strong>${escapeHtml(storeName)}</strong></header>
<h1>${escapeHtml(t("checkout.receipt.title"))} · ${escapeHtml(order.number)}</h1>
<p>${escapeHtml(t("checkout.receipt.date", { date: formatDate(order.createdAt, "long") }))}<br>${escapeHtml(order.email)}</p>
${fulfilment}
<table>
<thead><tr><th>${escapeHtml(t("checkout.receipt.item"))}</th><th class="num">${escapeHtml(t("common.qty"))}</th><th class="num">${escapeHtml(t("common.price"))}</th><th class="num">${escapeHtml(t("common.total"))}</th></tr></thead>
<tbody>${lines}</tbody>
<tfoot>${totals}<tr class="total"><td colspan="3">${escapeHtml(t("orders.totals.total"))}</td><td class="num">${escapeHtml(formatMoney(order.totals.total))}</td></tr></tfoot>
</table>
<h2>${escapeHtml(t("orders.detail.payment"))}</h2>
<p>${escapeHtml(order.payment.detail ?? method)}</p>
${order.giftMessage ? `<h2>${escapeHtml(t("orders.detail.giftMessage"))}</h2><p>${escapeHtml(order.giftMessage)}</p>` : ""}
<footer>${escapeHtml(t("checkout.receipt.thanks"))}<br>${escapeHtml(t("checkout.receipt.questions", { email: supportEmail }))}<br>${escapeHtml(t("checkout.receipt.demo"))}</footer>
</body>
</html>`;
}

export function downloadReceipt(order: Order, html: string): void {
  downloadText(`receipt-${order.number}.html`, html, "text/html;charset=utf-8");
}

/** Prints the receipt from a hidden frame, so only the receipt is printed. */
export function printReceipt(html: string): void {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = "position:fixed;inset-inline-end:0;bottom:0;width:0;height:0;border:0;";
  document.body.append(frame);
  const doc = frame.contentDocument;
  if (!doc || !frame.contentWindow) {
    frame.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  frame.contentWindow.focus();
  frame.contentWindow.print();
  window.setTimeout(() => frame.remove(), 1000);
}
