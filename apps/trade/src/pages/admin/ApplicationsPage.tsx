import { Link } from "react-router";
import { FileSearch, Inbox } from "lucide-react";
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
  PageHeader,
  Pagination,
  SearchField,
  Select,
  buttonVariants,
  type Column,
} from "@nb/ui";
import {
  APPLICATION_STATUSES,
  ApplicationStatusBadge,
  applicationPath,
  useApplications,
  type TradeApplication,
} from "@/entities/application";

const STATUS_OPTIONS = ["all", ...APPLICATION_STATUSES] as const;

const SORTERS: Record<string, (a: TradeApplication, b: TradeApplication) => number> = {
  reference: (a, b) => a.reference.localeCompare(b.reference),
  company: (a, b) => a.company.legalName.localeCompare(b.company.legalName),
  submitted: (a, b) => a.submittedAt.localeCompare(b.submittedAt),
  status: (a, b) => APPLICATION_STATUSES.indexOf(a.status) - APPLICATION_STATUSES.indexOf(b.status),
};

/** Store operator: trade-account applications to review, waiting ones first by default. */
export default function ApplicationsPage() {
  const { t, formatDate } = useI18n();
  const applications = useApplications();
  usePageMeta({ title: t("apply.admin.title"), noIndex: true });

  const pending = applications.filter((application) => application.status === "pending").length;
  const list = useDataList(applications, {
    persistKey: "admin-applications",
    searchText: (application) =>
      [
        application.reference,
        application.company.legalName,
        application.company.tradingName,
        application.company.taxId,
        application.contact.name,
        application.contact.email,
      ].join(" "),
    sorters: SORTERS,
    defaultSort: { id: "submitted", dir: "desc" },
    filters: { status: param.enum(STATUS_OPTIONS, "pending") },
    filterFn: (application, query) => query.status === "all" || application.status === query.status,
  });
  const { query, setQuery } = list;
  const hasFilters = Boolean(query.q) || query.status !== "all";

  const columns: Array<Column<TradeApplication>> = [
    {
      id: "company",
      header: t("apply.admin.col.company"),
      sortable: true,
      cell: (application) => (
        <span className="flex min-w-40 flex-col leading-tight">
          <Link
            to={applicationPath(application)}
            className="font-medium text-fg hover:text-primary hover:underline"
          >
            {application.company.legalName}
          </Link>
          <span className="text-xs text-fg-subtle">
            {t(`apply.industry.${application.company.industry}`)}
          </span>
        </span>
      ),
    },
    {
      id: "reference",
      header: t("apply.admin.col.reference"),
      sortable: true,
      cell: (application) => (
        <span className="font-mono text-xs whitespace-nowrap">{application.reference}</span>
      ),
    },
    {
      id: "contact",
      header: t("apply.admin.col.contact"),
      hideOnMobile: true,
      cell: ({ contact }) => (
        <span className="flex min-w-36 flex-col leading-tight">
          <span className="text-fg">{contact.name}</span>
          <span className="truncate text-xs text-fg-subtle">{contact.email}</span>
        </span>
      ),
    },
    {
      id: "terms",
      header: t("apply.admin.col.terms"),
      hideOnMobile: true,
      cell: (application) => (
        <span className="whitespace-nowrap">
          {t(`invoices.terms.${application.requestedTerms}`)}
        </span>
      ),
    },
    {
      id: "submitted",
      header: t("apply.admin.col.submitted"),
      sortable: true,
      cell: (application) => (
        <time dateTime={application.submittedAt} className="whitespace-nowrap">
          {formatDate(application.submittedAt)}
        </time>
      ),
    },
    {
      id: "status",
      header: t("apply.admin.col.status"),
      sortable: true,
      cell: (application) => <ApplicationStatusBadge status={application.status} />,
    },
    {
      id: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      align: "end",
      cell: (application) =>
        application.status === "pending" ? (
          <Link
            to={applicationPath(application)}
            className={buttonVariants({ size: "sm" })}
            aria-label={t("apply.admin.reviewNamed", { company: application.company.legalName })}
          >
            {t("apply.admin.review")}
          </Link>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("apply.admin.title")}
        description={t("apply.admin.description")}
        badge={
          <Badge tone={pending ? "warning" : "neutral"}>
            {t("apply.admin.pending", { count: pending })}
          </Badge>
        }
      />

      {applications.length === 0 ? (
        <EmptyState
          icon={<Inbox />}
          title={t("apply.admin.emptyTitle")}
          description={t("apply.admin.emptyBody")}
        />
      ) : (
        <>
          <ListToolbar
            search={
              <SearchField
                value={query.q}
                onChange={(q) => setQuery({ q })}
                label={t("apply.admin.searchLabel")}
                placeholder={t("apply.admin.searchPlaceholder")}
              />
            }
            filters={
              <div className="flex items-center gap-2 text-sm text-fg-muted">
                <label htmlFor="admin-application-status">{t("quotes.filterStatus")}</label>
                <Select
                  id="admin-application-status"
                  aria-label={t("quotes.filterStatus")}
                  value={query.status}
                  onValueChange={(status) => setQuery({ status })}
                  className="w-44"
                  options={STATUS_OPTIONS.map((status) => ({
                    value: status,
                    label:
                      status === "all" ? t("admin.users.allStatuses") : t(`apply.status.${status}`),
                  }))}
                />
              </div>
            }
          />

          <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
            {t("apply.admin.results", { count: list.total })}
          </p>

          <DataTable
            columns={columns}
            rows={list.rows}
            getRowId={(application) => application.id}
            sort={list.sort}
            onSort={list.toggleSort}
            caption={t("apply.admin.caption")}
            rowHref={(application) => applicationPath(application)}
            empty={
              <EmptyState
                icon={<FileSearch />}
                title={t("table.noMatches")}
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
