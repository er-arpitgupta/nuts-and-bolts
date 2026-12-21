import { useMemo, useState } from "react";
import { Building2, Pencil } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { LIST_PAGE_SIZES, useDataList } from "@nb/platform/hooks/useDataList";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  ListToolbar,
  Money,
  PageHeader,
  Pagination,
  Progress,
  SearchField,
  type Column,
} from "@nb/ui";
import { useInvoiceStore } from "@/entities/invoice";
import { availableCredit, useOrders } from "@/entities/order";
import { useCompanies, useUsers, type Company } from "@/entities/user";
import { useNow } from "@/pages/orders/model/useNow";
import { CompanySettingsDialog } from "./ui/CompanySettingsDialog";

interface CompanyRow {
  company: Company;
  users: number;
  credit: ReturnType<typeof availableCredit>;
}

/** Store operator: customer companies with their terms and credit lines. */
export default function CompaniesPage() {
  const { t } = useI18n();
  const companies = useCompanies();
  const users = useUsers();
  const invoices = useInvoiceStore((state) => state.invoices);
  const orders = useOrders();
  const now = useNow();
  usePageMeta({ title: t("company.admin.title"), noIndex: true });

  const rows = useMemo<CompanyRow[]>(
    () =>
      companies.map((company) => ({
        company,
        users: users.filter((user) => user.companyId === company.id).length,
        credit: availableCredit(company, invoices, orders, now),
      })),
    [companies, users, invoices, orders, now]
  );

  const list = useDataList(rows, {
    persistKey: "admin-companies",
    searchText: (row) => `${row.company.name} ${row.company.taxId}`,
    sorters: {
      name: (a, b) => a.company.name.localeCompare(b.company.name),
      users: (a, b) => a.users - b.users,
      limit: (a, b) => a.credit.limit - b.credit.limit,
      outstanding: (a, b) => a.credit.outstanding - b.credit.outstanding,
      available: (a, b) => a.credit.available - b.credit.available,
    },
    defaultSort: { id: "name", dir: "asc" },
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const editing = companies.find((company) => company.id === editingId) ?? null;

  const columns: Array<Column<CompanyRow>> = [
    {
      id: "name",
      header: t("company.admin.col.name"),
      sortable: true,
      cell: ({ company }) => (
        <span className="flex min-w-32 flex-col leading-tight">
          <span className="font-medium text-fg">{company.name}</span>
          <span className="font-mono text-xs whitespace-nowrap text-fg-subtle">
            {company.taxId}
          </span>
        </span>
      ),
    },
    {
      id: "users",
      header: t("company.admin.col.users"),
      sortable: true,
      cell: (row) => (
        <span className="whitespace-nowrap">{t("company.admin.users", { count: row.users })}</span>
      ),
    },
    {
      id: "terms",
      header: t("company.admin.col.terms"),
      cell: ({ company }) => (
        <span className="whitespace-nowrap">{t(`invoices.terms.${company.paymentTerms}`)}</span>
      ),
    },
    {
      id: "limit",
      header: t("company.admin.col.limit"),
      sortable: true,
      align: "end",
      cell: (row) => <Money value={row.credit.limit} />,
    },
    {
      id: "outstanding",
      header: t("company.admin.col.outstanding"),
      sortable: true,
      align: "end",
      cell: (row) => <Money value={row.credit.outstanding} />,
    },
    {
      id: "available",
      header: t("company.admin.col.available"),
      sortable: true,
      align: "end",
      cell: (row) => (
        <span className="inline-flex min-w-28 flex-col items-end gap-1">
          <Money value={row.credit.available} className="font-medium" />
          {row.credit.limit > 0 && (
            <Progress
              value={row.credit.available}
              max={row.credit.limit}
              tone={row.credit.available / row.credit.limit < 0.2 ? "danger" : "success"}
              label={t("company.admin.col.available")}
              className="h-1 w-24"
            />
          )}
        </span>
      ),
    },
    {
      id: "settings",
      header: t("company.admin.col.settings"),
      hideOnMobile: true,
      cell: ({ company }) => (
        <span className="flex flex-wrap gap-1">
          {company.poRequired && <Badge tone="info">{t("company.admin.poRequired")}</Badge>}
          {company.taxExempt && <Badge tone="accent">{t("company.admin.taxExempt")}</Badge>}
          {!company.poRequired && !company.taxExempt && (
            <span className="text-fg-subtle">{t("common.na")}</span>
          )}
        </span>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">{t("company.admin.col.actions")}</span>,
      align: "end",
      className: "relative",
      cell: ({ company }) => (
        <Button
          variant="secondary"
          size="sm"
          icon={<Pencil />}
          aria-label={t("company.admin.editLabel", { name: company.name })}
          onClick={() => {
            setEditingId(company.id);
            setDialogOpen(true);
          }}
        >
          {t("company.admin.edit")}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t("company.admin.title")} description={t("company.admin.description")} />
      <ListToolbar
        search={
          <SearchField
            value={list.query.q}
            onChange={(q) => list.setQuery({ q })}
            label={t("company.admin.searchLabel")}
            placeholder={t("company.admin.searchPlaceholder")}
          />
        }
        actions={
          <p className="text-sm text-fg-muted" aria-live="polite">
            {t("company.admin.count", { count: list.total })}
          </p>
        }
      />
      <DataTable
        columns={columns}
        rows={list.rows}
        getRowId={(row) => row.company.id}
        sort={list.sort}
        onSort={list.toggleSort}
        caption={t("company.admin.caption")}
        empty={<EmptyState compact icon={<Building2 />} title={t("company.admin.noMatches")} />}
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
      <CompanySettingsDialog
        open={dialogOpen}
        company={editing}
        onClose={() => setDialogOpen(false)}
      />
    </>
  );
}
