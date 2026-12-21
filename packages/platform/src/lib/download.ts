/** Saves text as a file in the browser (CSV exports, invoices). */
export function downloadText(
  filename: string,
  content: string,
  mime = "text/csv;charset=utf-8"
): void {
  // The BOM makes Excel open UTF-8 CSV files with the right encoding.
  const body = mime.startsWith("text/csv") ? `\uFEFF${content}` : content;
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
