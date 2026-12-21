import { useMemo } from "react";
import { Link } from "react-router";
import { FileQuestion, Inbox } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { LIST_PAGE_SIZES, useDataList } from "@nb/platform/hooks/useDataList";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param } from "@nb/platform/hooks/useUrlState";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  ListToolbar,
  Money,
  PageHeader,
  Pagination,
  SearchField,
  Select,
  buttonVariants,
  type Column,
} from "@nb/ui";
import {
  QUOTE_STATUSES,
  QuoteStatusBadge,
  quoteStatus,
  quoteTotals,
  useQuotes,
  type Quote,
  type QuoteStatus,
} from "@/entities/quote";
import { useCompanies } from "@/entities/user";

const STATUS_OPTIONS = ["all", ...QUOTE_STATUSES] as const;

interface Row {
  quote: Quote;
  status: QuoteStatus;
  company: string;
}

const SORTERS: Record<string, (a: Row, b: Row) => number> = {
  number: (a, b) => a.quote.number.localeCompare(b.quote.number),
  company: (a, b) => a.company.localeCompare(b.company),
  date: (a, b) => a.quote.createdAt.localeCompare(b.quote.createdAt),
  total: (a, b) => quoteTotals(a.quote).quoted - quoteTotals(b.quote).quoted,
  status: (a, b) => QUOTE_STATUSES.indexOf(a.status) - QUOTE_STATUSES.indexOf(b.status),
};

const quoteStates = (quotes: readonly Quote[], companyName: (id: string) => string): Row[] =>
  quotes.map((quote) => ({
    quote,
    status: quoteStatus(quote),
    company: companyName(quote.companyId),
  }));

/** Store back office: every request for quote across companies, waiting ones first by default. */
export default function QuoteRequestsPage() {
  const { t, formatDate, formatNumber } = useI18n();
  const quotes = useQuotes();
  const companies = useCompanies();
  usePageMeta({ title: t("quotes.admin.title"), noIndex: true });

  const rows = useMemo(
    () => quoteStates(quotes, (id) => companies.find((company) => company.id === id)?.name ?? id),
    [quotes, companies]
  );
  const pending = rows.filter((row) => row.status === "requested").length;
  const list = useDataList(rows, {
    persistKey: "admin-quotes",
    searchText: (row) =>
      [row.quote.number, row.company, row.quote.buyerName, row.quote.buyerEmail].join(" "),
    sorters: SORTERS,
    defaultSort: { id: "date", dir: "desc" },
    filters: { status: param.enum(STATUS_OPTIONS, "requested") },
    filterFn: (row, query) => query.status === "all" || row.status === query.status,
  });
  const { query, setQuery } = list;
  const hasFilters = Boolean(query.q) || query.status !== "all";

  const columns: Array<Column<Row>> = [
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
    { id: "company", header: t("quotes.col.company"), sortable: true, cell: (row) => row.company },
    {
      id: "buyer",
      header: t("quotes.col.buyer"),
      cell: ({ quote }) => quote.buyerName,
      hideOnMobile: true,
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
    {
      id: "lines",
      header: t("quotes.col.lines"),
      align: "end",
      cell: ({ quote }) => <span className="tabular-nums">{formatNumber(quote.lines.length)}</span>,
    },
    {
      id: "total",
      header: t("quotes.col.total"),
      sortable: true,
      align: "end",
      cell: ({ quote }) => {
        const priced = quote.lines.every((line) => line.quotedUnitPrice !== null);
        return (
          <Money
            value={priced ? quoteTotals(quote).quoted : quoteTotals(quote).list}
            className={priced ? "font-medium" : "text-fg-muted"}
          />
        );
      },
    },
    {
      id: "status",
      header: t("quotes.col.status"),
      sortable: true,
      cell: ({ status }) => <QuoteStatusBadge status={status} />,
    },
    {
      id: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      align: "end",
      cell: ({ quote, status }) =>
        status === "requested" ? (
          <Link
            to={`/account/quotes/${quote.id}#quote-respond`}
            className={buttonVariants({ size: "sm" })}
          >
            {t("quotes.admin.respond")}
          </Link>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("quotes.admin.title")}
        description={t("quotes.admin.description")}
        badge={
          <Badge tone={pending ? "warning" : "neutral"}>
            {t("quotes.admin.pending", { count: pending })}
          </Badge>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<Inbox />}
          title={t("quotes.admin.emptyTitle")}
          description={t("quotes.admin.emptyBody")}
        />
      ) : (
        <>
          <ListToolbar
            search={
              <SearchField
                value={query.q}
                onChange={(q) => setQuery({ q })}
                label={t("quotes.searchLabel")}
                placeholder={t("quotes.admin.searchPlaceholder")}
              />
            }
            filters={
              <div className="flex items-center gap-2 text-sm text-fg-muted">
                <label htmlFor="admin-quote-status">{t("quotes.filterStatus")}</label>
                <Select
                  id="admin-quote-status"
                  aria-label={t("quotes.filterStatus")}
                  value={query.status}
                  onValueChange={(status) => setQuery({ status })}
                  className="w-48"
                  options={STATUS_OPTIONS.map((status) => ({
                    value: status,
                    label:
                      status === "all" ? t("quotes.allStatuses") : t(`quotes.status.${status}`),
                  }))}
                />
              </div>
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
            caption={t("quotes.admin.caption")}
            rowHref={({ quote }) => `/account/quotes/${quote.id}`}
            empty={
              <EmptyState
                icon={<FileQuestion />}
                title={t("quotes.noMatches")}
                action={
                  hasFilters && (
                    <Button variant="secondary" onClick={() => setQuery({ q: "", status: "all" })}>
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
      )}
    </>
  );
}
