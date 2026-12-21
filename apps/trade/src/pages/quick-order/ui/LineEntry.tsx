import { Eraser, Plus, X } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { Button, Kbd, RemoteImg } from "@nb/ui";
import type { Product } from "@/entities/product";
import { ProductPicker } from "@/features/product-picker/ProductPicker";
import type { EntryRow } from "../model/parse";
import { MAX_ROWS, blankRow, blankRows, INITIAL_ROWS } from "../model/rows";

const skuInputId = (row: EntryRow) => `quick-order-sku-${row.id}`;
const qtyInputId = (row: EntryRow) => `quick-order-qty-${row.id}`;

/** Focus after React has rendered the rows that were just added. */
const focusLater = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

/** "Enter SKUs": one row per product with an autocomplete and a quantity; Enter moves down. */
export function LineEntry({
  rows,
  onRowsChange,
  byId,
}: {
  rows: EntryRow[];
  onRowsChange: (rows: EntryRow[]) => void;
  byId: ReadonlyMap<number, Product>;
}) {
  const { t, formatMoney } = useI18n();

  const patch = (id: string, change: Partial<EntryRow>) =>
    onRowsChange(rows.map((row) => (row.id === id ? { ...row, ...change } : row)));

  const addRows = (count: number) => {
    const added = blankRows(Math.min(count, MAX_ROWS - rows.length));
    if (!added.length) return;
    onRowsChange([...rows, ...added]);
    focusLater(skuInputId(added[0]!));
  };

  const removeRow = (index: number) => {
    const remaining = rows.filter((_, position) => position !== index);
    const next = remaining.length ? remaining : [blankRow()];
    onRowsChange(next);
    focusLater(skuInputId(next[Math.min(index, next.length - 1)]!));
  };

  const moveDown = (index: number) => {
    const next = rows[index + 1];
    if (next) document.getElementById(skuInputId(next))?.focus();
    else addRows(1);
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        className="hidden grid-cols-[2rem_minmax(0,1fr)_7rem_2.5rem] gap-2 px-0.5 text-xs font-medium text-fg-subtle sm:grid"
        aria-hidden="true"
      >
        <span>#</span>
        <span>{t("quickOrder.entry.product")}</span>
        <span>{t("common.quantity")}</span>
        <span />
      </div>
      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const product = row.productId === null ? null : (byId.get(row.productId) ?? null);
          const line = index + 1;
          return (
            <li
              key={row.id}
              className="grid grid-cols-[1.5rem_minmax(0,1fr)_5.5rem_2.5rem] items-start gap-2 sm:grid-cols-[2rem_minmax(0,1fr)_7rem_2.5rem]"
            >
              <span
                className="pt-2.5 text-end text-xs font-medium text-fg-subtle tabular-nums sm:text-start"
                aria-hidden="true"
              >
                {line}
              </span>
              <div className="min-w-0">
                <ProductPicker
                  id={skuInputId(row)}
                  value={row.text}
                  label={t("quickOrder.entry.productFor", { line })}
                  placeholder={t("quickOrder.entry.placeholder")}
                  onValueChange={(text) => patch(row.id, { text, productId: null })}
                  onSelect={(picked) => {
                    patch(row.id, {
                      text: picked.sku,
                      productId: picked.id,
                      quantity: row.quantity || String(picked.moq),
                    });
                    focusLater(qtyInputId(row));
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      document.getElementById(qtyInputId(row))?.focus();
                    }
                  }}
                />
                {product && (
                  <p className="mt-1 flex min-w-0 animate-fade-in items-center gap-2 text-xs text-fg-muted">
                    <RemoteImg
                      src={product.thumbnail}
                      alt=""
                      className="size-5 shrink-0 rounded bg-surface-2 object-contain"
                    />
                    <span className="truncate">{product.title}</span>
                    <span className="shrink-0 text-fg-subtle tabular-nums">
                      {t("quickOrder.entry.unitPrice", { price: formatMoney(product.price) })}
                    </span>
                  </p>
                )}
              </div>
              <input
                id={qtyInputId(row)}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label={t("quickOrder.entry.quantityFor", { line })}
                placeholder={product ? String(product.moq) : undefined}
                value={row.quantity}
                onChange={(event) =>
                  patch(row.id, { quantity: event.target.value.replace(/[^\d]/g, "") })
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    moveDown(index);
                  }
                }}
                className="h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-end text-sm text-fg tabular-nums shadow-xs transition-[border-color,box-shadow] placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:outline-none"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeRow(index)}
                aria-label={t("quickOrder.entry.removeRow", { line })}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<Plus aria-hidden="true" />}
          onClick={() => addRows(1)}
          disabled={rows.length >= MAX_ROWS}
        >
          {t("quickOrder.entry.addRow")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => addRows(5)}
          disabled={rows.length >= MAX_ROWS}
        >
          {t("quickOrder.entry.addRows")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<Eraser aria-hidden="true" />}
          onClick={() => onRowsChange(blankRows(INITIAL_ROWS))}
          className="ms-auto"
        >
          {t("quickOrder.entry.clear")}
        </Button>
      </div>
      <p className="text-xs text-fg-subtle">
        <Trans k="quickOrder.entry.hint" tags={{ kbd: (children) => <Kbd>{children}</Kbd> }} />
      </p>
    </div>
  );
}
