import { useMemo } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSearch,
  FileText,
  ListFilter,
  Wallet,
} from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { LIST_PAGE_SIZES, useDataList } from "@nb/platform/hooks/useDataList";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param } from "@nb/platform/hooks/useUrlState";
import { downloadText } from "@nb/platform/lib/download";
import {
  Button,
  DataTable,
  EmptyState,
  ListToolbar,
  Money,
  PageHeader,
  Pagination,
  SearchField,
  Stat,
  toast,
  type Column,
} from "@nb/ui";
import {
  InvoiceStatusBadge,
  invoiceStatus,
  useInvoiceStore,
  type Invoice,
} from "@/entities/invoice";
import { useCompanies, usePermissions } from "@/entities/user";
import { selectionChips } from "@/pages/orders/model/filter-chips";
import { csvFileName } from "@/pages/orders/model/orders-list";
import { useNow } from "@/pages/orders/model/useNow";
import { ActiveFilterChips } from "@/pages/orders/ui/ActiveFilterChips";
import { MultiSelectFilter } from "@/pages/orders/ui/MultiSelectFilter";
import {
  INVOICE_STATUSES,
  daysOverdue,
  invoiceSearchText,
  invoiceSummary,
  invoicesInScope,
  invoicesToCsv,
  statusRank,
} from "./model/invoices";

function DueCell({ invoice, now }: { invoice: Invoice; now: Date }) {
  const { t, formatDate, formatRelative } = useI18n();
  const status = invoiceStatus(invoice, now);
  const hint =
    status === "overdue"
      ? t("invoices.overdueBy", { count: daysOverdue(invoice, now) })
      : status === "open"
        ? t("invoices.dueIn", { time: formatRelative(invoice.dueAt, now.getTime()) })
        : status === "paid" && invoice.paidAt
          ? t("invoices.paidOn", { date: formatDate(invoice.paidAt) })
          : null;
  return (
    <span className="flex flex-col leading-tight">
      <time dateTime={invoice.dueAt} className="whitespace-nowrap">
        {formatDate(invoice.dueAt)}
      </time>
      {hint && (
        <span
          className={cn(
            "text-xs",
            status === "overdue" ? "font-medium text-danger" : "text-fg-subtle"
          )}
        >
          {hint}
        </span>
      )}
    </span>
  );
}

export default function InvoicesPage() {
  const { t, tOr, formatDate } = useI18n();
  const { user, can, isSuperAdmin } = usePermissions();
  const companies = useCompanies();
  const invoices = useInvoiceStore((state) => state.invoices);
  const now = useNow();
  usePageMeta({ title: t("invoices.title"), noIndex: true });

  const rows = useMemo(() => invoicesInScope(invoices, user), [invoices, user]);
  const summary = useMemo(() => invoiceSummary(rows, now), [rows, now]);
  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const invoice of rows) {
      const status = invoiceStatus(invoice, now);
      counts.set(status, (counts.get(status) ?? 0) + 1);
    }
    return counts;
  }, [rows, now]);

  const list = useDataList(rows, {
    persistKey: "invoices",
    searchText: invoiceSearchText,
    sorters: {
      issued: (a, b) => a.issuedAt.localeCompare(b.issuedAt),
      number: (a, b) => a.number.localeCompare(b.number),
      due: (a, b) => a.dueAt.localeCompare(b.dueAt),
      amount: (a, b) => a.amount - b.amount,
      status: (a, b) => statusRank(a, now) - statusRank(b, now),
    },
    defaultSort: { id: "issued", dir: "desc" },
    filters: { status: param.list() },
    filterFn: (invoice, query) =>
      !query.status.length || query.status.includes(invoiceStatus(invoice, now)),
  });
  const { query, setQuery } = list;
  const hasFilters = Boolean(query.q || query.status.length);
  const clearFilters = () => setQuery({ q: "", status: [] });
  const showCompany = isSuperAdmin;
  const showBuyer = can("viewCompanyOrders");
  const companyName = (id: string) => companies.find((company) => company.id === id)?.name ?? id;

  const exportCsv = () => {
    downloadText(csvFileName("invoices", now), invoicesToCsv(list.filtered, t, now));
    toast.success(t("invoices.exported", { count: list.total }));
  };

  const columns: Array<Column<Invoice>> = [
    {
      id: "number",
      header: t("invoices.col.number"),
      sortable: true,
      cell: (invoice) => (
        <Link
          to={`/account/invoices/${invoice.id}`}
          className="font-medium whitespace-nowrap text-primary hover:underline"
        >
          {invoice.number}
        </Link>
      ),
    },
    {
      id: "order",
      header: t("invoices.col.order"),
      cell: (invoice) => (
        <Link
          to={`/account/orders/${invoice.orderNumber}`}
          className="whitespace-nowrap text-fg-muted hover:text-primary hover:underline"
        >
          {invoice.orderNumber}
        </Link>
      ),
    },
    ...(showCompany
      ? [
          {
            id: "company",
            header: t("invoices.col.company"),
            cell: (invoice: Invoice) => companyName(invoice.companyId),
          },
        ]
      : []),
    ...(showBuyer
      ? [
          {
            id: "buyer",
            header: t("invoices.col.buyer"),
            hideOnMobile: true,
            cell: (invoice: Invoice) => invoice.buyerName,
          },
        ]
      : []),
    {
      id: "issued",
      header: t("invoices.col.issued"),
      sortable: true,
      cell: (invoice) => (
        <time dateTime={invoice.issuedAt} className="whitespace-nowrap">
          {formatDate(invoice.issuedAt)}
        </time>
      ),
    },
    {
      id: "due",
      header: t("invoices.col.due"),
      sortable: true,
      cell: (invoice) => <DueCell invoice={invoice} now={now} />,
    },
    {
      id: "amount",
      header: t("invoices.col.amount"),
      sortable: true,
      align: "end",
      cell: (invoice) => <Money value={invoice.amount} className="font-medium" />,
    },
    {
      id: "status",
      header: t("invoices.col.status"),
      sortable: true,
      cell: (invoice) => <InvoiceStatusBadge status={invoiceStatus(invoice, now)} />,
    },
    {
      id: "terms",
      header: t("invoices.col.terms"),
      hideOnMobile: true,
      cell: (invoice) => (
        <span className="whitespace-nowrap text-fg-muted">
          {t(`invoices.terms.${invoice.paymentTerms}`)}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t("invoices.title")} description={t("invoices.description")} />

      <section aria-label={t("invoices.title")} className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat
          icon={<Wallet />}
          tone="info"
          label={t("invoices.summary.outstanding")}
          value={<Money value={summary.outstanding.amount} />}
          hint={t("invoices.summary.outstandingHint", { count: summary.outstanding.count })}
        />
        <Stat
          icon={<AlertTriangle />}
          tone={summary.overdue.count ? "danger" : "neutral"}
          label={t("invoices.summary.overdue")}
          value={
            <Money
              value={summary.overdue.amount}
              className={cn(summary.overdue.count > 0 && "text-danger")}
            />
          }
          hint={t("invoices.summary.overdueHint", { count: summary.overdue.count })}
        />
        <Stat
          icon={<CheckCircle2 />}
          tone="success"
          label={t("invoices.summary.paid")}
          value={<Money value={summary.paidRecently.amount} />}
          hint={t("invoices.summary.paidHint", { count: summary.paidRecently.count })}
        />
      </section>

      {rows.length === 0 ? (
        <EmptyState
          icon={<FileText />}
          title={t("invoices.empty.title")}
          description={t("invoices.empty.body")}
        />
      ) : (
        <>
          <ListToolbar
            search={
              <SearchField
                value={query.q}
                onChange={(q) => setQuery({ q })}
                label={t("invoices.searchLabel")}
                placeholder={t("invoices.searchPlaceholder")}
              />
            }
            filters={
              <MultiSelectFilter
                label={t("invoices.filter.status")}
                groupLabel={t("invoices.filter.statusLabel")}
                icon={<ListFilter />}
                value={query.status}
                onChange={(status) => setQuery({ status })}
                options={INVOICE_STATUSES.map((status) => ({
                  value: status,
                  label: t(`invoices.status.${status}`),
                  count: statusCounts.get(status) ?? 0,
                }))}
              />
            }
            actions={
              <Button
                variant="secondary"
                icon={<Download />}
                onClick={exportCsv}
                disabled={!list.total}
              >
                {t("common.exportCsv")}
              </Button>
            }
            chips={
              query.status.length ? (
                <ActiveFilterChips
                  filters={selectionChips(
                    "status",
                    query.status,
                    (status) => tOr(`invoices.status.${status}`, status),
                    (status) => setQuery({ status })
                  )}
                  onClear={clearFilters}
                />
              ) : undefined
            }
          />

          <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
            {t("invoices.count", { count: list.total })}
          </p>

          <DataTable
            columns={columns}
            rows={list.rows}
            getRowId={(invoice) => invoice.id}
            sort={list.sort}
            onSort={list.toggleSort}
            caption={t("invoices.tableCaption")}
            rowHref={(invoice) => `/account/invoices/${invoice.id}`}
            empty={
              <EmptyState
                icon={<FileSearch />}
                title={t("invoices.noMatches.title")}
                description={t("invoices.noMatches.body")}
                action={
                  hasFilters && (
                    <Button variant="secondary" onClick={clearFilters}>
                      {t("invoices.clearFilters")}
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
