import type { ReactNode } from "react";
import { Link } from "react-router";
import { Download, ListFilter, PackageCheck, PackageSearch, Store, Truck } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { LIST_PAGE_SIZES, useDataList } from "@nb/platform/hooks/useDataList";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param } from "@nb/platform/hooks/useUrlState";
import { downloadText } from "@nb/platform/lib/download";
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
  toast,
  type Column,
} from "@nb/ui";
import { ORDER_STATUSES, useOrdersStore, type Order, type OrderStatus } from "@/entities/order";
import { orderSearchText, ordersToCsv, unitCount } from "@/entities/order/model/admin-export";
import { csvFileName, inDateRange, isDateInput, listParam, parseDateInput } from "./model/filters";
import {
  ActiveFilterChips,
  DateRangeFilter,
  MultiSelectFilter,
  OrderStatusBadge,
  type ActiveFilter,
} from "./ui/filters";

const SORTERS: Record<"date" | "number" | "total" | "status", (a: Order, b: Order) => number> = {
  date: (a, b) => a.createdAt.localeCompare(b.createdAt),
  number: (a, b) => a.number.localeCompare(b.number),
  total: (a, b) => a.totals.total - b.totals.total,
  status: (a, b) => ORDER_STATUSES.indexOf(a.status) - ORDER_STATUSES.indexOf(b.status),
};

const QUEUES: Array<{
  id: "toShip" | "inTransit" | "toCollect";
  statuses: OrderStatus[];
  icon: ReactNode;
}> = [
  { id: "toShip", statuses: ["confirmed", "processing"], icon: <Truck /> },
  { id: "inTransit", statuses: ["shipped", "out_for_delivery"], icon: <PackageCheck /> },
  { id: "toCollect", statuses: ["ready_for_pickup"], icon: <Store /> },
];

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));

/** Every order: search, status and date filters in the URL, pagination and CSV export. */
export default function AdminOrdersPage() {
  const { t, formatDate, formatNumber } = useI18n();
  const orders = useOrdersStore((state) => state.orders);
  usePageMeta({ title: t("admin.orders.title"), noIndex: true });

  const list = useDataList(orders, {
    persistKey: "admin-orders",
    searchText: orderSearchText,
    sorters: SORTERS,
    defaultSort: { id: "date", dir: "desc" },
    filters: {
      status: listParam(ORDER_STATUSES),
      from: param.string(),
      to: param.string(),
    },
    filterFn: (order, query) =>
      (!query.status.length || query.status.includes(order.status)) &&
      inDateRange(order.createdAt, query.from, query.to),
  });
  const { query, setQuery } = list;
  const countOf = (statuses: readonly OrderStatus[]) =>
    orders.filter((order) => statuses.includes(order.status)).length;
  const clearAll = () => setQuery({ q: "", status: [], from: "", to: "" });

  const chips = (() => {
    const result: ActiveFilter[] = query.status.map((status) => ({
      id: `status-${status}`,
      label: t(`orders.status.${status}`),
      onRemove: () => setQuery({ status: query.status.filter((item) => item !== status) }),
    }));
    const from = isDateInput(query.from) ? formatDate(parseDateInput(query.from)) : "";
    const to = isDateInput(query.to) ? formatDate(parseDateInput(query.to)) : "";
    if (from || to)
      result.push({
        id: "date",
        label:
          from && to
            ? t("admin.filter.chipRange", { from, to })
            : from
              ? t("admin.filter.chipFrom", { date: from })
              : t("admin.filter.chipTo", { date: to }),
        onRemove: () => setQuery({ from: "", to: "" }),
      });
    return result;
  })();

  const exportCsv = () => {
    const csv = ordersToCsv(list.filtered, {
      headers: [
        t("admin.orders.csv.number"),
        t("admin.orders.csv.date"),
        t("admin.orders.csv.status"),
        t("admin.orders.csv.customer"),
        t("admin.orders.csv.email"),
        t("admin.orders.csv.units"),
        t("admin.orders.csv.payment"),
        t("admin.orders.csv.total"),
      ],
      status: (status) => t(`orders.status.${status}`),
      payment: (method) => t(`payments.method.${method}`),
    });
    downloadText(csvFileName("orders", new Date()), csv);
    toast.success(t("admin.orders.exported", { count: list.total }));
  };

  const columns: Array<Column<Order>> = [
    {
      id: "number",
      header: t("admin.orders.col.number"),
      sortable: true,
      cell: (order) => (
        <Link
          to={`/admin/orders/${order.number}`}
          className="font-medium text-primary hover:underline"
        >
          {order.number}
        </Link>
      ),
    },
    {
      id: "date",
      header: t("admin.orders.col.date"),
      sortable: true,
      cell: (order) => (
        <time dateTime={order.createdAt} className="whitespace-nowrap">
          {formatDate(order.createdAt)}
        </time>
      ),
    },
    {
      id: "customer",
      header: t("admin.orders.col.customer"),
      cell: (order) => (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate font-medium">{order.shippingAddress?.name ?? order.email}</span>
          <span className="flex items-center gap-1.5 truncate text-xs text-fg-subtle">
            {order.email}
            {!order.customerId && <Badge className="py-0">{t("admin.guest")}</Badge>}
          </span>
        </span>
      ),
    },
    {
      id: "items",
      header: t("admin.orders.col.items"),
      hideOnMobile: true,
      cell: (order) => (
        <span className="tabular-nums">{t("common.units", { count: unitCount(order) })}</span>
      ),
    },
    {
      id: "fulfilment",
      header: t("admin.orders.col.fulfilment"),
      hideOnMobile: true,
      cell: (order) => t(`orders.fulfilment.${order.fulfilment.method}`),
    },
    {
      id: "total",
      header: t("admin.orders.col.total"),
      sortable: true,
      align: "end",
      cell: (order) => <Money value={order.totals.total} className="font-medium" />,
    },
    {
      id: "status",
      header: t("admin.orders.col.status"),
      sortable: true,
      cell: (order) => <OrderStatusBadge status={order.status} />,
    },
  ];

  return (
    <>
      <PageHeader title={t("admin.orders.title")} description={t("admin.orders.description")} />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {QUEUES.map((queue) => {
          const active = same(query.status, queue.statuses);
          return (
            <button
              key={queue.id}
              type="button"
              aria-pressed={active}
              onClick={() => setQuery({ status: active ? [] : queue.statuses })}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-2xl border bg-surface p-4 text-start shadow-card transition-[border-color,transform] hover:-translate-y-0.5 hover:border-border-strong [&_svg]:size-5",
                active ? "border-primary ring-2 ring-primary/20" : "border-border"
              )}
            >
              <span
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg"
                aria-hidden="true"
              >
                {queue.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-fg-muted">
                  {t(`admin.orders.queue.${queue.id}`)}
                </span>
                <span className="block text-2xl font-semibold text-fg tabular-nums">
                  {formatNumber(countOf(queue.statuses))}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <ListToolbar
        search={
          <SearchField
            value={query.q}
            onChange={(q) => setQuery({ q })}
            label={t("admin.orders.searchLabel")}
            placeholder={t("admin.orders.searchPlaceholder")}
          />
        }
        filters={
          <>
            <MultiSelectFilter
              label={t("admin.filter.status")}
              groupLabel={t("admin.filter.statusLabel")}
              icon={<ListFilter />}
              value={query.status}
              onChange={(status) => setQuery({ status })}
              options={ORDER_STATUSES.map((status) => ({
                value: status,
                label: t(`orders.status.${status}`),
                count: countOf([status]),
              }))}
            />
            <DateRangeFilter
              from={query.from}
              to={query.to}
              onChange={(range) => setQuery(range)}
            />
          </>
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
        chips={chips.length ? <ActiveFilterChips filters={chips} onClear={clearAll} /> : undefined}
      />

      <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
        {t("admin.orders.count", { count: list.total })}
      </p>

      <DataTable
        columns={columns}
        rows={list.rows}
        getRowId={(order) => order.id}
        sort={list.sort}
        onSort={list.toggleSort}
        caption={t("admin.orders.caption")}
        rowHref={(order) => `/admin/orders/${order.number}`}
        empty={
          <EmptyState
            icon={<PackageSearch />}
            title={t("admin.orders.empty.title")}
            description={t("admin.orders.empty.body")}
            action={
              list.hasActiveFilters && (
                <Button variant="secondary" onClick={clearAll}>
                  {t("admin.filter.clear")}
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
