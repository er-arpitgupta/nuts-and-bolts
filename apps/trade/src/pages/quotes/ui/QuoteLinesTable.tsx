import { Link } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { fromCents, toCents } from "@nb/platform/lib/money";
import { Badge, DataTable, Money, type Column, RemoteImg } from "@nb/ui";
import type { QuoteLine } from "@/entities/quote";

/** Quote lines: list price vs quoted price, savings per line and line total. */
export function QuoteLinesTable({ lines, priced }: { lines: QuoteLine[]; priced: boolean }) {
  const { t, formatNumber, formatPercent } = useI18n();
  const hasTargets = lines.some((line) => line.targetUnitPrice !== null);

  const columns: Array<Column<QuoteLine>> = [
    {
      id: "product",
      header: t("quotes.detail.col.product"),
      cell: (line) => (
        <span className="flex min-w-0 items-center gap-3">
          <RemoteImg
            src={line.thumbnail}
            alt=""
            loading="lazy"
            className="size-10 shrink-0 rounded-lg bg-surface-2 object-contain"
          />
          <span className="min-w-0">
            <Link
              to={`/product/${line.productId}`}
              className="line-clamp-1 font-medium text-fg hover:text-primary"
            >
              {line.title}
            </Link>
            <span className="block font-mono text-xs text-fg-subtle">{line.sku}</span>
          </span>
        </span>
      ),
    },
    {
      id: "quantity",
      header: t("quotes.detail.col.quantity"),
      align: "end",
      cell: (line) => <span className="tabular-nums">{formatNumber(line.quantity)}</span>,
    },
    {
      id: "list",
      header: t("quotes.detail.col.list"),
      align: "end",
      cell: (line) => (
        <Money value={line.listUnitPrice} className={priced ? "text-fg-muted" : undefined} />
      ),
    },
    ...(hasTargets
      ? [
          {
            id: "target",
            header: t("quotes.detail.col.target"),
            align: "end" as const,
            cell: (line: QuoteLine) =>
              line.targetUnitPrice === null ? (
                <span className="text-fg-subtle">{t("common.na")}</span>
              ) : (
                <Money value={line.targetUnitPrice} />
              ),
          },
        ]
      : []),
    {
      id: "quoted",
      header: t("quotes.detail.col.quoted"),
      align: "end",
      cell: (line) =>
        line.quotedUnitPrice === null ? (
          <Badge tone="warning">{t("quotes.detail.pending")}</Badge>
        ) : (
          <Money value={line.quotedUnitPrice} className="font-semibold text-fg" />
        ),
    },
    {
      id: "savings",
      header: t("quotes.detail.col.savings"),
      align: "end",
      cell: (line) => {
        if (line.quotedUnitPrice === null)
          return <span className="text-fg-subtle">{t("common.na")}</span>;
        const saving = fromCents(
          (toCents(line.listUnitPrice) - toCents(line.quotedUnitPrice)) * line.quantity
        );
        if (saving <= 0) return <span className="text-fg-subtle">{t("common.na")}</span>;
        return (
          <span className="flex flex-col items-end">
            <Money value={saving} className="font-medium text-success" />
            <span className="text-xs text-success">
              {formatPercent(1 - line.quotedUnitPrice / line.listUnitPrice, 1)}
            </span>
          </span>
        );
      },
    },
    {
      id: "total",
      header: t("quotes.detail.col.total"),
      align: "end",
      cell: (line) => (
        <Money
          value={fromCents(toCents(line.quotedUnitPrice ?? line.listUnitPrice) * line.quantity)}
          className="font-semibold"
        />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={lines}
      getRowId={(line) => String(line.productId)}
      caption={t("quotes.detail.caption")}
    />
  );
}
