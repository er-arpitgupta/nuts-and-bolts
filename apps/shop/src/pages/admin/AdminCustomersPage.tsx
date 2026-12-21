import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Mail, MessageSquare, ShieldCheck, Smartphone, Users } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { LIST_PAGE_SIZES, useDataList } from "@nb/platform/hooks/useDataList";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param } from "@nb/platform/hooks/useUrlState";
import {
  Avatar,
  Badge,
  Button,
  DataTable,
  DescriptionList,
  Dialog,
  EmptyState,
  ListToolbar,
  Money,
  PageHeader,
  Pagination,
  SearchField,
  Select,
  type Column,
} from "@nb/ui";
import { formatAddress, initials } from "@nb/commerce/account";
import { useCustomersStore } from "@/entities/customer";
import { useOrdersStore } from "@/entities/order";
import { CUSTOMER_SORTERS, customerSummaries, type CustomerSummary } from "./model/customers";
import { OrderStatusBadge } from "./ui/filters";

const ROLES = ["customers", "operators"] as const;
/** The shared avatar's palette puts white initials below 4.5:1 contrast; use the soft tokens. */
const AVATAR_COLORS = "bg-primary-soft text-primary-soft-fg";

function MarketingBadges({ summary }: { summary: CustomerSummary }) {
  const { t } = useI18n();
  const { email, sms, push } = summary.customer.marketing;
  if (!email && !sms && !push)
    return <span className="text-xs text-fg-subtle">{t("admin.customers.marketingNone")}</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {email && (
        <Badge tone="success">
          <Mail aria-hidden="true" />
          {t("admin.customers.channel.email")}
        </Badge>
      )}
      {sms && (
        <Badge tone="success">
          <MessageSquare aria-hidden="true" />
          {t("admin.customers.channel.sms")}
        </Badge>
      )}
      {push && (
        <Badge tone="success">
          <Smartphone aria-hidden="true" />
          {t("admin.customers.channel.push")}
        </Badge>
      )}
    </span>
  );
}

function CustomerDrawer({
  summary: requested,
  onClose,
}: {
  summary: CustomerSummary | null;
  onClose: () => void;
}) {
  const { t, formatDate, formatDateTime, formatMoney } = useI18n();
  const orders = useOrdersStore((state) => state.orders);
  // Keep showing the last customer while the drawer slides out.
  const [summary, setSummary] = useState(requested);
  const [previous, setPrevious] = useState(requested);
  if (requested !== previous) {
    setPrevious(requested);
    if (requested) setSummary(requested);
  }
  const customer = summary?.customer;
  const own = useMemo(
    () =>
      customer
        ? orders
            .filter((order) => order.customerId === customer.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, 5)
        : [],
    [orders, customer]
  );
  return (
    <Dialog
      open={requested !== null}
      onClose={onClose}
      variant="drawer-end"
      title={customer?.name ?? ""}
      description={customer?.email}
    >
      {summary && customer && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <Avatar
              name={customer.name}
              initials={initials(customer.name)}
              size="lg"
              className={AVATAR_COLORS}
            />
            <div className="flex flex-col gap-1">
              {customer.isOperator ? (
                <Badge tone="accent">
                  <ShieldCheck aria-hidden="true" />
                  {t("admin.customers.operator")}
                </Badge>
              ) : (
                <Badge>{t("admin.customers.shopper")}</Badge>
              )}
              <p className="text-xs text-fg-subtle">
                {t("admin.customers.since", { date: formatDate(customer.createdAt) })}
              </p>
            </div>
          </div>
          <DescriptionList
            columns={2}
            items={[
              { term: t("admin.customers.col.orders"), details: summary.orders },
              { term: t("admin.customers.col.spent"), details: formatMoney(summary.spent) },
              { term: t("common.phone"), details: customer.phone || t("common.na") },
              {
                term: t("admin.customers.lastLogin"),
                details: customer.lastLoginAt
                  ? formatDateTime(customer.lastLoginAt)
                  : t("admin.customers.neverSignedIn"),
              },
              {
                term: t("admin.customers.provider"),
                details: t(`admin.customers.providerName.${customer.authProvider}`),
              },
              {
                term: t("admin.customers.referral"),
                details: <code className="font-mono text-xs">{customer.referralCode}</code>,
              },
              ...(customer.referredBy
                ? [
                    {
                      term: t("admin.customers.referredBy"),
                      details: <code className="font-mono text-xs">{customer.referredBy}</code>,
                    },
                  ]
                : []),
              {
                term: t("admin.customers.col.marketing"),
                details: <MarketingBadges summary={summary} />,
              },
            ]}
          />
          <section aria-labelledby="customer-addresses">
            <h3 id="customer-addresses" className="mb-2 text-sm font-semibold text-fg">
              {t("admin.customers.addresses")}
            </h3>
            {customer.addresses.length ? (
              <ul className="flex flex-col gap-2 text-sm text-fg-muted">
                {customer.addresses.map((address) => (
                  <li key={address.id} className="rounded-xl bg-surface-2 p-3">
                    <span className="block font-medium text-fg">
                      {address.label}
                      {address.id === customer.defaultAddressId && (
                        <Badge tone="primary" className="ms-2">
                          {t("admin.customers.default")}
                        </Badge>
                      )}
                    </span>
                    {formatAddress(address)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fg-muted">{t("admin.customers.noAddresses")}</p>
            )}
          </section>
          <section aria-labelledby="customer-orders">
            <h3 id="customer-orders" className="mb-2 text-sm font-semibold text-fg">
              {t("admin.customers.recentOrders")}
            </h3>
            {own.length ? (
              <ul className="flex flex-col divide-y divide-border">
                {own.map((order) => (
                  <li key={order.id} className="flex items-center justify-between gap-3 py-2">
                    <div>
                      <Link
                        to={`/admin/orders/${order.number}`}
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        {order.number}
                      </Link>
                      <p className="text-xs text-fg-subtle">{formatDate(order.createdAt)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-sm tabular-nums">
                        {formatMoney(order.totals.total)}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fg-muted">{t("admin.customers.noOrders")}</p>
            )}
          </section>
        </div>
      )}
    </Dialog>
  );
}

/** Customer accounts with their orders, spend and marketing consent. */
export default function AdminCustomersPage() {
  const { t, formatDate } = useI18n();
  const customers = useCustomersStore((state) => state.customers);
  const orders = useOrdersStore((state) => state.orders);
  const [selected, setSelected] = useState<string | null>(null);
  usePageMeta({ title: t("admin.customers.title"), noIndex: true });
  const rows = useMemo(() => customerSummaries(customers, orders), [customers, orders]);

  const list = useDataList(rows, {
    persistKey: "admin-customers",
    searchText: (row) =>
      [row.customer.name, row.customer.email, row.customer.phone, row.customer.referralCode].join(
        " "
      ),
    sorters: CUSTOMER_SORTERS,
    defaultSort: { id: "last", dir: "desc" },
    filters: { role: param.enum(["", ...ROLES], "") },
    filterFn: (row, query) =>
      !query.role ||
      (query.role === "operators" ? row.customer.isOperator : !row.customer.isOperator),
    defaultPageSize: 25,
  });
  const { query, setQuery } = list;
  const current = rows.find((row) => row.customer.id === selected) ?? null;

  const columns: Array<Column<CustomerSummary>> = [
    {
      id: "name",
      header: t("admin.customers.col.name"),
      sortable: true,
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-3">
          <Avatar
            name={row.customer.name}
            initials={initials(row.customer.name)}
            size="sm"
            className={AVATAR_COLORS}
          />
          <span className="flex min-w-0 flex-col">
            <button
              type="button"
              onClick={() => setSelected(row.customer.id)}
              className="cursor-pointer truncate text-start font-medium text-primary hover:underline"
            >
              {row.customer.name}
            </button>
            <span className="truncate text-xs text-fg-subtle">{row.customer.email}</span>
          </span>
          {row.customer.isOperator && <Badge tone="accent">{t("admin.customers.operator")}</Badge>}
        </span>
      ),
    },
    {
      id: "orders",
      header: t("admin.customers.col.orders"),
      sortable: true,
      align: "end",
      cell: (row) => <span className="tabular-nums">{row.orders}</span>,
    },
    {
      id: "spent",
      header: t("admin.customers.col.spent"),
      sortable: true,
      align: "end",
      cell: (row) => <Money value={row.spent} className="font-medium" />,
    },
    {
      id: "last",
      header: t("admin.customers.col.last"),
      sortable: true,
      cell: (row) =>
        row.lastOrderAt ? (
          <time dateTime={row.lastOrderAt}>{formatDate(row.lastOrderAt)}</time>
        ) : (
          <span className="text-fg-subtle">{t("admin.customers.never")}</span>
        ),
    },
    {
      id: "marketing",
      header: t("admin.customers.col.marketing"),
      cell: (row) => <MarketingBadges summary={row} />,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("admin.customers.title")}
        description={t("admin.customers.description")}
      />
      <ListToolbar
        search={
          <SearchField
            value={query.q}
            onChange={(q) => setQuery({ q })}
            label={t("admin.customers.searchLabel")}
            placeholder={t("admin.customers.searchPlaceholder")}
          />
        }
        filters={
          <Select
            aria-label={t("admin.customers.roleLabel")}
            value={query.role}
            onValueChange={(role) => setQuery({ role })}
            className="w-48"
            options={[
              { value: "", label: t("admin.customers.allRoles") },
              { value: "customers", label: t("admin.customers.roles.customers") },
              { value: "operators", label: t("admin.customers.roles.operators") },
            ]}
          />
        }
      />
      <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
        {t("admin.customers.count", { count: list.total })}
      </p>
      <DataTable
        columns={columns}
        rows={list.rows}
        getRowId={(row) => row.customer.id}
        sort={list.sort}
        onSort={list.toggleSort}
        caption={t("admin.customers.caption")}
        empty={
          <EmptyState
            icon={<Users />}
            title={t("admin.customers.empty.title")}
            description={t("admin.customers.empty.body")}
            action={
              <Button variant="secondary" onClick={() => setQuery({ q: "", role: "" })}>
                {t("admin.filter.clear")}
              </Button>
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
      <CustomerDrawer summary={current} onClose={() => setSelected(null)} />
    </>
  );
}
