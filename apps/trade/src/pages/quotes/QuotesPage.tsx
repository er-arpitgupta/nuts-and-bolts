import { useMemo } from "react";
import { Link } from "react-router";
import { FileQuestion, FileText, Plus } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { LIST_PAGE_SIZES, useDataList } from "@nb/platform/hooks/useDataList";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param } from "@nb/platform/hooks/useUrlState";
import {
  Button,
  DataTable,
  EmptyState,
  ListToolbar,
  Money,
  PageHeader,
  Pagination,
  SearchField,
  buttonVariants,
  type Column,
} from "@nb/ui";
import { QuoteStatusBadge, quoteTotals, useQuotes } from "@/entities/quote";
import { useCurrentUser } from "@/entities/user";
import {
  QUOTE_SORTERS,
  STATUS_FILTERS,
  quoteSearchText,
  statusCounts,
  visibleQuotes,
  type QuoteRow,
} from "./model/quotes";
import { QuoteStatusFilter } from "./ui/QuoteStatusFilter";

export default function QuotesPage() {
  const { t, formatDate, formatNumber } = useI18n();
  const user = useCurrentUser();
  const quotes = useQuotes();
  usePageMeta({ title: t("quotes.title"), noIndex: true });

  const rows = useMemo(() => visibleQuotes(quotes, user), [quotes, user]);
  const counts = useMemo(() => statusCounts(rows), [rows]);
  const companyView = Boolean(user && (user.isSuperAdmin || user.role !== "buyer"));
  const list = useDataList(rows, {
    persistKey: "quotes",
    searchText: quoteSearchText,
    sorters: QUOTE_SORTERS,
    defaultSort: { id: "date", dir: "desc" },
    filters: { status: param.enum(STATUS_FILTERS, "all") },
    filterFn: (row, query) => query.status === "all" || row.status === query.status,
  });
  const { query, setQuery } = list;
  const hasFilters = Boolean(query.q) || query.status !== "all";
  const clearFilters = () => setQuery({ q: "", status: "all" });

  const columns: Array<Column<QuoteRow>> = [
    {
      id: "number",
      header: t("quotes.col.number"),
      sortable: true,
      cell: ({ quote }) => (
        <Link
          to={`/account/quotes/${quote.id}`}
          className="font-medium whitespace-nowrap text-fg hover:text-primary hover:underline"
        >
          {quote.number}
        </Link>
      ),
    },
    {
      id: "date",
      header: t("quotes.col.date"),
      sortable: true,
      cell: ({ quote }) => (
        <time dateTime={quote.createdAt} className="whitespace-nowrap">
          {formatDate(quote.createdAt)}
        </time>
      ),
    },
    ...(companyView
      ? [
          {
            id: "buyer",
            header: t("quotes.col.buyer"),
            cell: ({ quote }: QuoteRow) => quote.buyerName,
          },
        ]
      : []),
    {
      id: "lines",
      header: t("quotes.col.lines"),
      sortable: true,
      align: "end",
      cell: ({ quote }) => <span className="tabular-nums">{formatNumber(quote.lines.length)}</span>,
    },
    {
      id: "total",
      header: t("quotes.col.total"),
      sortable: true,
      align: "end",
      cell: ({ quote, status }) =>
        quote.lines.some((line) => line.quotedUnitPrice === null) ? (
          <span className="flex flex-col items-end">
            <Money value={quoteTotals(quote).list} className="text-fg-muted" />
            <span className="text-xs text-fg-subtle">
              {status === "requested" ? t("quotes.listEstimate") : t("quotes.listOnly")}
            </span>
          </span>
        ) : (
          <Money value={quoteTotals(quote).quoted} className="font-medium" />
        ),
    },
    {
      id: "status",
      header: t("quotes.col.status"),
      sortable: true,
      cell: ({ status }) => <QuoteStatusBadge status={status} />,
    },
    {
      id: "validUntil",
      header: t("quotes.col.validUntil"),
      sortable: true,
      cell: (row) => {
        const info = row.status === "quoted" ? row.validity : null;
        if (!row.quote.validUntil) return <span className="text-fg-subtle">{t("common.na")}</span>;
        return (
          <span className="flex flex-col">
            <span className="whitespace-nowrap">{formatDate(row.quote.validUntil)}</span>
            {info && !info.expired && (
              <span
                className={
                  info.daysLeft <= 5 ? "text-xs font-medium text-warning" : "text-xs text-fg-subtle"
                }
              >
                {t("quotes.detail.daysLeft", { count: info.daysLeft })}
              </span>
            )}
          </span>
        );
      },
    },
  ];

  const header = (
    <PageHeader
      title={t("quotes.title")}
      description={companyView ? t("quotes.descriptionCompany") : t("quotes.description")}
      actions={
        <Link to="/account/quotes/new" className={buttonVariants({})}>
          <Plus aria-hidden="true" />
          {t("quotes.new")}
        </Link>
      }
    />
  );

  if (!rows.length) {
    return (
      <>
        {header}
        <EmptyState
          icon={<FileText />}
          title={t("quotes.empty.title")}
          description={t("quotes.empty.body")}
          action={
            <Link to="/account/quotes/new" className={buttonVariants({})}>
              {t("quotes.empty.cta")}
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      {header}
      <ListToolbar
        search={
          <SearchField
            value={query.q}
            onChange={(q) => setQuery({ q })}
            label={t("quotes.searchLabel")}
            placeholder={t("quotes.searchPlaceholder")}
          />
        }
        chips={
          <QuoteStatusFilter
            value={query.status}
            onChange={(status) => setQuery({ status })}
            counts={counts}
            total={rows.length}
          />
        }
      />

      <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
        {t("quotes.results", { count: list.total })}
      </p>

      <DataTable
        columns={columns}
        rows={list.rows}
        getRowId={({ quote }) => quote.id}
        sort={list.sort}
        onSort={list.toggleSort}
        caption={t("quotes.caption")}
        rowHref={({ quote }) => `/account/quotes/${quote.id}`}
        empty={
          <EmptyState
            icon={<FileQuestion />}
            title={t("quotes.noMatches")}
            action={
              hasFilters && (
                <Button variant="secondary" onClick={clearFilters}>
                  {t("quotes.clearFilters")}
                </Button>
              )
            }
          />
        }
      />

      <Pagination
        className="mt-4"
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
        pageSizeOptions={LIST_PAGE_SIZES}
      />
    </>
  );
}
