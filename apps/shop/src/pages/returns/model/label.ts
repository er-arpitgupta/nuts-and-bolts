import type { I18n } from "@nb/platform/i18n";
import { countryName, formatAddress } from "@nb/commerce/account";
import type { Order, ReturnRequest } from "@/entities/order";
import { lineKeyOf } from "@/widgets/order-details/order-view";

/** The returns centre parcels go to (courier returns). */
export const RETURNS_CENTRE = {
  name: "Nuts & Bolts Shop Returns",
  line1: "4100 Logistics Pkwy, Dock 7",
  city: "Austin",
  region: "TX",
  postalCode: "78744",
  country: "US",
};

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

/** Bars of a decorative barcode for a return number (deterministic widths). */
export function barcodeBars(text: string): number[] {
  return [...text].flatMap((char) => {
    const code = char.charCodeAt(0);
    return [1 + (code % 3), 1 + ((code >> 2) % 2), 1 + ((code >> 3) % 3)];
  });
}

/** Lines of a return with the product titles from the order. */
export function returnItems(
  request: Pick<ReturnRequest, "lines">,
  order: Pick<Order, "lines"> | null
) {
  return request.lines.map((line) => {
    const ordered = order?.lines.find((candidate) => lineKeyOf(candidate) === lineKeyOf(line));
    return {
      key: lineKeyOf(line),
      title: ordered?.title ?? `#${line.productId}`,
      variantLabel: ordered?.variantLabel ?? null,
      thumbnail: ordered?.thumbnail ?? "",
      productId: line.productId,
      quantity: line.quantity,
      reason: line.reason,
    };
  });
}

/** Printable return label (simulated: not valid for shipping). */
export function returnLabelHtml(
  request: ReturnRequest,
  order: Order | null,
  { t, locale, language, dir }: Pick<I18n, "t" | "locale" | "language" | "dir">
): string {
  const from = order?.shippingAddress ?? order?.billingAddress ?? null;
  const to = `${escapeHtml(RETURNS_CENTRE.name)}<br>${escapeHtml(
    formatAddress({ ...RETURNS_CENTRE, country: countryName(RETURNS_CENTRE.country, locale) })
  )}`;
  const bars = barcodeBars(request.number)
    .map(
      (width, index) =>
        `<span style="width:${width * 2}px;background:${index % 2 ? "#fff" : "#000"}"></span>`
    )
    .join("");
  const items = returnItems(request, order)
    .map(
      (item) =>
        `<li>${item.quantity} × ${escapeHtml(item.title)}${item.variantLabel ? ` (${escapeHtml(item.variantLabel)})` : ""}</li>`
    )
    .join("");
  return `<!doctype html>
<html lang="${escapeHtml(language)}" dir="${escapeHtml(dir)}">
<head><meta charset="utf-8"><title>${escapeHtml(t("returns.label.title", { number: request.number }))}</title>
<style>
  body { font: 14px/1.5 system-ui, sans-serif; color: #111; margin: 24px; }
  .label { max-width: 520px; border: 2px dashed #111; padding: 20px; }
  h1 { font-size: 18px; margin: 0 0 12px; } h2 { font-size: 12px; text-transform: uppercase; color: #555; margin: 16px 0 4px; }
  .rma { font: 700 28px/1.2 ui-monospace, monospace; letter-spacing: 2px; }
  .bars { display: flex; height: 64px; margin: 12px 0; } .bars span { display: block; height: 100%; }
  small { color: #555; }
</style></head>
<body><div class="label">
<h1>${escapeHtml(request.dropOff === "branch" ? t("returns.label.branch") : t("returns.label.courier"))}</h1>
<h2>${escapeHtml(t("returns.label.rma"))}</h2><div class="rma">${escapeHtml(request.number)}</div>
<div class="bars">${bars}</div>
<h2>${escapeHtml(t("returns.label.order"))}</h2><div>${escapeHtml(request.orderNumber)}</div>
<h2>${escapeHtml(t("returns.label.to"))}</h2><div>${to}</div>
${from ? `<h2>${escapeHtml(t("returns.label.from"))}</h2><div>${escapeHtml(from.name)}<br>${escapeHtml(formatAddress({ ...from, country: countryName(from.country, locale) }))}</div>` : ""}
<h2>${escapeHtml(t("returns.label.items"))}</h2><ul>${items}</ul>
<p>${escapeHtml(request.dropOff === "branch" ? t("returns.label.instructionsBranch") : t("returns.label.instructionsCourier"))}</p>
<small>${escapeHtml(t("returns.label.demo"))}</small>
</div></body></html>`;
}
