import { useState } from "react";
import { Link } from "react-router";
import { PackageX, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Input,
  Money,
  QuantityStepper,
  type Column,
} from "@nb/ui";
import type { ListItem } from "@/entities/list";
import {
  MAX_LINE_QTY,
  normalizeQuantity,
  ProductImage,
  productPath,
  StockBadge,
  tierFor,
  type Product,
} from "@/entities/product";
import { lineTotal } from "../model/lists";

export interface ListRow {
  item: ListItem;
  product: Product | null;
}

/** Free-text note per line; saved when the field loses focus or on Enter. */
function NoteInput({
  value,
  onCommit,
  label,
}: {
  value: string;
  onCommit: (note: string) => void;
  label: string;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(value);
  const [previous, setPrevious] = useState(value);
  if (value !== previous) {
    setPrevious(value);
    setDraft(value);
  }
  const commit = () => {
    const next = draft.trim();
    if (next !== value) onCommit(next);
  };
  return (
    <Input
      inputSize="sm"
      aria-label={label}
      placeholder={t("lists.items.notePlaceholder")}
      value={draft}
      maxLength={120}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        }
      }}
      className="min-w-36"
    />
  );
}

export function ListItemsTable({
  rows,
  loading,
  editable,
  onQuantity,
  onNote,
  onRemove,
}: {
  rows: ListRow[];
  loading: boolean;
  editable: boolean;
  onQuantity: (productId: number, quantity: number) => void;
  onNote: (productId: number, note: string) => void;
  onRemove: (row: ListRow) => void;
}) {
  const { t, formatNumber, formatPercent } = useI18n();
  const titleOf = (row: ListRow) =>
    row.product?.title ?? t("lists.items.unavailable", { id: row.item.productId });

  const columns: Array<Column<ListRow>> = [
    {
      id: "product",
      header: t("lists.items.product"),
      cell: ({ item, product }) =>
        product ? (
          <div className="flex min-w-56 items-center gap-3">
            <ProductImage product={product} className="size-12 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <Link
                to={productPath(product)}
                className="line-clamp-2 font-medium text-fg hover:text-primary hover:underline"
              >
                {product.title}
              </Link>
              <p className="mt-0.5 text-xs text-fg-subtle">
                <span className="font-mono">{product.sku}</span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                {t("product.moq", { count: product.moq })}
                {product.packSize > 1 && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    {t("product.packSize", { count: product.packSize })}
                  </>
                )}
              </p>
              <div className="mt-1.5">
                <StockBadge product={product} />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span
              className="grid size-12 shrink-0 place-items-center rounded-lg bg-surface-2 text-fg-subtle"
              aria-hidden="true"
            >
              <PackageX className="size-5" />
            </span>
            <div>
              <p className="font-medium text-fg">
                {t("lists.items.unavailable", { id: item.productId })}
              </p>
              <p className="text-xs text-fg-subtle">{t("lists.items.unavailableHint")}</p>
            </div>
          </div>
        ),
    },
    {
      id: "quantity",
      header: t("common.quantity"),
      cell: ({ item, product }) =>
        editable && product ? (
          <QuantityStepper
            size="sm"
            value={item.quantity}
            min={product.moq}
            step={product.packSize}
            max={MAX_LINE_QTY}
            normalize={(raw) => normalizeQuantity(product, raw)}
            onChange={(quantity) => onQuantity(product.id, quantity)}
            label={t("common.quantityFor", { name: product.title })}
          />
        ) : (
          <span className="tabular-nums">{formatNumber(item.quantity)}</span>
        ),
    },
    {
      id: "note",
      header: t("lists.items.note"),
      cell: (row) =>
        editable ? (
          <NoteInput
            value={row.item.note}
            onCommit={(note) => onNote(row.item.productId, note)}
            label={t("lists.items.noteFor", { name: titleOf(row) })}
          />
        ) : (
          <span className="text-fg-muted">{row.item.note || t("common.na")}</span>
        ),
    },
    {
      id: "unit",
      header: t("common.unitPrice"),
      align: "end",
      cell: ({ item, product }) => {
        if (!product) return t("common.na");
        const tier = tierFor(product, item.quantity);
        return (
          <span className="inline-flex flex-col items-end gap-0.5">
            <Money value={tier.unitPrice} />
            {tier.discountPercent > 0 && (
              <Badge tone="success" className="text-[0.6875rem]">
                {t("product.tierSave", { percent: formatPercent(tier.discountPercent / 100) })}
              </Badge>
            )}
          </span>
        );
      },
    },
    {
      id: "total",
      header: t("lists.items.lineTotal"),
      align: "end",
      cell: ({ item, product }) =>
        product ? (
          <Money value={lineTotal(product, item.quantity)} className="font-semibold" />
        ) : (
          t("common.na")
        ),
    },
  ];

  if (editable) {
    columns.push({
      id: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      align: "end",
      // Keeps the visually hidden header inside the scroll container.
      className: "relative",
      cell: (row) => (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onRemove(row)}
          aria-label={t("lists.items.removeNamed", { name: titleOf(row) })}
          className="hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      ),
    });
  }

  return (
    <DataTable
      caption={t("lists.items.caption")}
      columns={columns}
      rows={rows}
      loading={loading}
      getRowId={(row) => String(row.item.productId)}
      empty={
        <EmptyState
          compact
          icon={<PackageX />}
          title={t("lists.items.emptyTitle")}
          description={editable ? t("lists.items.emptyBody") : t("lists.items.emptyReadOnly")}
        />
      }
    />
  );
}
