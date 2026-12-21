import { Link } from "react-router";
import { AlertCircle, CheckCircle2, FileText, ListPlus, ShoppingCart, Wand2 } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, DataTable, EmptyState, Money, buttonVariants, type Column } from "@nb/ui";
import { MAX_LINE_QTY, ProductImage, productPath } from "@/entities/product";
import type { QuickOrderSummary, ValidatedLine } from "../model/parse";

const STATUS_TONE = { ok: "success", adjusted: "warning", error: "danger" } as const;
const STATUS_ICON = { ok: CheckCircle2, adjusted: Wand2, error: AlertCircle };

function useIssueText() {
  const { t } = useI18n();
  return (line: ValidatedLine): string[] => {
    const notes: string[] = [];
    if (line.error) notes.push(t(`quickOrder.issue.${line.error}`));
    if (line.adjustment && line.product) {
      const count =
        line.adjustment === "belowMoq"
          ? line.product.moq
          : line.adjustment === "notPackMultiple"
            ? line.product.packSize
            : MAX_LINE_QTY;
      notes.push(t(`quickOrder.issue.${line.adjustment}`, { count }));
    }
    if (line.lines.length > 1) notes.push(t("quickOrder.issue.merged"));
    return notes;
  };
}

/** Validation table (status per line) with totals and the quick order actions. */
export function ResultsPanel({
  lines,
  summary,
  onAddToCart,
  onSaveAsList,
  quoteHref,
}: {
  lines: ValidatedLine[];
  summary: QuickOrderSummary;
  onAddToCart: () => void;
  onSaveAsList: () => void;
  quoteHref: string;
}) {
  const { t, formatList, formatNumber } = useI18n();
  const issueText = useIssueText();

  const columns: Array<Column<ValidatedLine>> = [
    {
      id: "product",
      header: t("quickOrder.col.product"),
      cell: (line) =>
        line.product ? (
          <span className="flex min-w-0 items-center gap-3">
            <ProductImage product={line.product} className="size-10 shrink-0 rounded-lg" />
            <span className="min-w-0">
              <Link
                to={productPath(line.product)}
                className="line-clamp-1 font-medium text-fg hover:text-primary"
              >
                {line.product.title}
              </Link>
              <span className="block font-mono text-xs text-fg-subtle">{line.product.sku}</span>
            </span>
          </span>
        ) : (
          <span className="block font-mono text-sm break-all text-fg-muted">
            {line.sku || t("common.na")}
          </span>
        ),
    },
    {
      id: "line",
      header: t("quickOrder.col.line"),
      cell: (line) => (
        <span className="text-fg-muted tabular-nums">
          {formatList(line.lines.map((value) => formatNumber(value)))}
        </span>
      ),
    },
    {
      id: "requested",
      header: t("quickOrder.col.requested"),
      align: "end",
      cell: (line) => (
        <span className="tabular-nums">
          {line.requested === null ? t("common.na") : formatNumber(line.requested)}
        </span>
      ),
    },
    {
      id: "quantity",
      header: t("quickOrder.col.quantity"),
      align: "end",
      cell: (line) =>
        line.status === "error" ? (
          t("common.na")
        ) : (
          <span
            className={cn(
              "font-semibold tabular-nums",
              line.status === "adjusted" && "text-warning"
            )}
          >
            {formatNumber(line.quantity)}
          </span>
        ),
    },
    {
      id: "unitPrice",
      header: t("common.unitPrice"),
      align: "end",
      cell: (line) => (line.status === "error" ? t("common.na") : <Money value={line.unitPrice} />),
    },
    {
      id: "total",
      header: t("quickOrder.col.total"),
      align: "end",
      cell: (line) =>
        line.status === "error" ? (
          t("common.na")
        ) : (
          <Money value={line.lineTotal} className="font-semibold" />
        ),
    },
    {
      id: "status",
      header: t("common.status"),
      className: "min-w-52",
      cell: (line) => {
        const Icon = STATUS_ICON[line.status];
        const notes = issueText(line);
        return (
          <span className="flex flex-col items-start gap-1">
            <Badge tone={STATUS_TONE[line.status]}>
              <Icon aria-hidden="true" />
              {t(`quickOrder.status.${line.status}`)}
            </Badge>
            {notes.map((note) => (
              <span key={note} className="text-xs text-fg-muted">
                {note}
              </span>
            ))}
          </span>
        );
      },
    },
  ];

  return (
    <section aria-labelledby="quick-order-results" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="quick-order-results" className="text-xl font-semibold tracking-tight text-fg">
          {t("quickOrder.results.title")}
        </h2>
        {lines.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" aria-live="polite">
            <Badge tone="success">{t("quickOrder.results.ready", { count: summary.ready })}</Badge>
            {summary.adjusted > 0 && (
              <Badge tone="warning">
                {t("quickOrder.results.adjusted", { count: summary.adjusted })}
              </Badge>
            )}
            {summary.errors > 0 && (
              <Badge tone="danger">
                {t("quickOrder.results.errors", { count: summary.errors })}
              </Badge>
            )}
          </div>
        )}
      </div>

      <DataTable
        caption={t("quickOrder.results.caption")}
        columns={columns}
        rows={lines}
        getRowId={(line) => line.key}
        empty={<EmptyState compact icon={<ShoppingCart />} title={t("quickOrder.results.empty")} />}
      />

      {lines.length > 0 && (
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5 lg:sticky lg:bottom-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm text-fg-muted">{t("quickOrder.results.estimatedTotal")}</p>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <Money
                value={summary.total}
                className="text-2xl font-semibold tracking-tight text-fg"
              />
              <span className="text-sm text-fg-muted">
                {t("common.units", { count: summary.units })}
              </span>
            </p>
            {summary.errors > 0 && (
              <p className="mt-1 text-xs text-danger">
                {t("quickOrder.results.skipped", { count: summary.errors })}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              to={quoteHref}
              aria-disabled={summary.ready === 0 || undefined}
              onClick={(event) => summary.ready === 0 && event.preventDefault()}
              className={buttonVariants({
                variant: "secondary",
                size: "lg",
                className: cn(summary.ready === 0 && "pointer-events-none"),
              })}
            >
              <FileText aria-hidden="true" />
              {t("quickOrder.requestQuote")}
            </Link>
            <Button
              variant="secondary"
              size="lg"
              icon={<ListPlus aria-hidden="true" />}
              onClick={onSaveAsList}
              disabled={summary.ready === 0}
            >
              {t("quickOrder.saveAsList")}
            </Button>
            <Button
              size="lg"
              icon={<ShoppingCart aria-hidden="true" />}
              onClick={onAddToCart}
              disabled={summary.ready === 0}
            >
              {t("quickOrder.addToCart", { count: summary.ready })}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
