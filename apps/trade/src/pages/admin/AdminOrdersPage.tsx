import { useMemo, useState, type ReactNode } from "react";
import {
  Building2,
  Download,
  Hourglass,
  ListFilter,
  PackageCheck,
  PackageSearch,
  Truck,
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
  Select,
  toast,
  type Column,
} from "@nb/ui";
import {
  ORDER_STATUSES,
  OrderStatusBadge,
  ordersInScope,
  useOrders,
  type Order,
  type OrderStatus,
} from "@/entities/order";
import { useCompanies, useCurrentUser } from "@/entities/user";
import { dateRangeChip, selectionChips } from "@/pages/orders/model/filter-chips";
import type { FulfilmentAction } from "@/pages/orders/model/fulfilment";
import {
  ORDER_SORTERS,
  TO_FULFIL,
  csvFileName,
  exportOrdersCsv,
  listParamWithDefault,
  matchesOrderFilters,
  orderSearchText,
  sameSelection,
} from "@/pages/orders/model/orders-list";
import { ActiveFilterChips } from "@/pages/orders/ui/ActiveFilterChips";
import { DateRangeFilter } from "@/pages/orders/ui/DateRangeFilter";
import { FulfilmentDialog } from "@/pages/orders/ui/FulfilmentDialog";
import { MultiSelectFilter } from "@/pages/orders/ui/MultiSelectFilter";
import { OrderItemsCell, OrderNumberLink } from "@/pages/orders/ui/OrderCells";

function QueueTile({
  label,
  count,
  icon,
  active,
  onClick,
}: {
  label: string;
  count: number;
  icon: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  const { formatNumber } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-2xl border bg-surface p-4 text-start shadow-card transition-[border-color,transform] hover:-translate-y-0.5 hover:border-border-strong [&_svg]:size-5",
        active ? "border-primary ring-2 ring-primary/20" : "border-border"
      )}
    >
      <span
        className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg"
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-fg-muted">{label}</span>
        <span className="block text-2xl font-semibold text-fg tabular-nums">
          {formatNumber(count)}
        </span>
      </span>
    </button>
  );
}

/** Store operator: every order across companies, filtered to "to fulfil" by default, with ship/deliver actions. */
export default function AdminOrdersPage() {
  const i18n = useI18n();
  const { t, tOr, formatDate } = i18n;
  const user = useCurrentUser();
  const companies = useCompanies();
  const orders = useOrders();
  usePageMeta({ title: t("orders.admin.title"), noIndex: true });

  const rows = useMemo(() => ordersInScope(orders, user, "all"), [orders, user]);
  const companyName = (id: string) => companies.find((company) => company.id === id)?.name ?? id;

  const list = useDataList(rows, {
    persistKey: "admin-orders",
    searchText: (order) => `${orderSearchText(order)} ${companyName(order.companyId)}`,
    sorters: ORDER_SORTERS,
    defaultSort: { id: "date", dir: "desc" },
    filters: {
      status: listParamWithDefault(TO_FULFIL),
      company: param.string(),
      from: param.string(),
      to: param.string(),
    },
    filterFn: (order, query) =>
      (!query.company || order.companyId === query.company) && matchesOrderFilters(order, query),
  });
  const { query, setQuery } = list;

  const [target, setTarget] = useState<{ orderId: string; action: FulfilmentAction } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const targetOrder = target ? (orders.find((order) => order.id === target.orderId) ?? null) : null;
  const startFulfilment = (order: Order, action: FulfilmentAction) => {
    setTarget({ orderId: order.id, action });
    setDialogOpen(true);
  };

  const countOf = (status: OrderStatus) => rows.filter((order) => order.status === status).length;
  const onlyStatus = (status: OrderStatus) => sameSelection(query.status, [status]);
  const isDefaultStatus = sameSelection(query.status, TO_FULFIL);
  const toggleQueue = (status: OrderStatus) =>
    setQuery({ status: onlyStatus(status) ? [...TO_FULFIL] : [status] });
  const hasFilters = Boolean(
    query.q || query.company || query.from || query.to || !isDefaultStatus
  );
  const showAll = () => setQuery({ q: "", company: "", from: "", to: "", status: [] });

  const chips = [
    ...(isDefaultStatus
      ? []
      : selectionChips(
          "status",
          query.status,
          (status) => tOr(`orders.status.${status}`, status),
          (status) => setQuery({ status })
        )),
    ...(query.company
      ? [
          {
            id: "company",
            label: companyName(query.company),
            onRemove: () => setQuery({ company: "" }),
          },
        ]
      : []),
    ...dateRangeChip(i18n, query.from, query.to, () => setQuery({ from: "", to: "" })),
  ];

  const exportCsv = () => {
    downloadText(csvFileName("all-orders", new Date()), exportOrdersCsv(list.filtered, t));
    toast.success(t("orders.exported", { count: list.total }));
  };

  const columns: Array<Column<Order>> = [
    {
      id: "number",
      header: t("orders.col.number"),
      sortable: true,
      cell: (order) => <OrderNumberLink order={order} />,
    },
    {
      id: "date",
      header: t("orders.col.date"),
      sortable: true,
      cell: (order) => (
        <time dateTime={order.createdAt} className="whitespace-nowrap">
          {formatDate(order.createdAt)}
        </time>
      ),
    },
    {
      id: "company",
      header: t("orders.col.company"),
      cell: (order) => (
        <span className="flex flex-col leading-tight">
          <span className="font-medium">{companyName(order.companyId)}</span>
          <span className="text-xs text-fg-subtle">{order.buyerName}</span>
        </span>
      ),
    },
    {
      id: "items",
      header: t("orders.col.items"),
      hideOnMobile: true,
      cell: (order) => <OrderItemsCell order={order} />,
    },
    {
      id: "total",
      header: t("orders.col.total"),
      sortable: true,
      align: "end",
      cell: (order) => <Money value={order.totals.total} className="font-medium" />,
    },
    {
      id: "status",
      header: t("orders.col.status"),
      sortable: true,
      cell: (order) => <OrderStatusBadge status={order.status} />,
    },
    {
      id: "actions",
      header: <span className="sr-only">{t("orders.col.actions")}</span>,
      align: "end",
      className: "relative",
      cell: (order) =>
        order.status === "processing" ? (
          <Button
            size="sm"
            icon={<Truck />}
            aria-label={t("orders.admin.shipLabel", { number: order.number })}
            onClick={() => startFulfilment(order, "ship")}
          >
            {t("orders.admin.ship")}
          </Button>
        ) : order.status === "shipped" ? (
          <Button
            size="sm"
            variant="secondary"
            icon={<PackageCheck />}
            aria-label={t("orders.admin.deliverLabel", { number: order.number })}
            onClick={() => startFulfilment(order, "deliver")}
          >
            {t("orders.admin.deliver")}
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader title={t("orders.admin.title")} description={t("orders.admin.description")} />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <QueueTile
          label={t("orders.admin.toShip")}
          count={countOf("processing")}
          icon={<Truck />}
          active={onlyStatus("processing")}
          onClick={() => toggleQueue("processing")}
        />
        <QueueTile
          label={t("orders.admin.inTransit")}
          count={countOf("shipped")}
          icon={<PackageCheck />}
          active={onlyStatus("shipped")}
          onClick={() => toggleQueue("shipped")}
        />
        <QueueTile
          label={t("orders.admin.awaitingApproval")}
          count={countOf("pending_approval")}
          icon={<Hourglass />}
          active={onlyStatus("pending_approval")}
          onClick={() => toggleQueue("pending_approval")}
        />
      </div>

      <ListToolbar
        search={
          <SearchField
            value={query.q}
            onChange={(q) => setQuery({ q })}
            label={t("orders.searchLabel")}
            placeholder={t("orders.searchPlaceholder")}
          />
        }
        filters={
          <>
            <MultiSelectFilter
              label={isDefaultStatus ? t("orders.admin.toFulfil") : t("orders.filter.status")}
              groupLabel={t("orders.filter.statusLabel")}
              icon={<ListFilter />}
              value={query.status}
              onChange={(status) => setQuery({ status })}
              options={ORDER_STATUSES.map((status) => ({
                value: status,
                label: t(`orders.status.${status}`),
                count: countOf(status),
              }))}
            />
            <Select
              aria-label={t("orders.filter.company")}
              value={query.company}
              onValueChange={(company) => setQuery({ company })}
              className="w-48"
              options={[
                { value: "", label: t("orders.filter.allCompanies") },
                ...companies.map((company) => ({ value: company.id, label: company.name })),
              ]}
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
        chips={chips.length ? <ActiveFilterChips filters={chips} onClear={showAll} /> : undefined}
      />

      <p className="mb-3 flex items-center gap-2 text-sm text-fg-muted" aria-live="polite">
        <Building2 className="size-4" aria-hidden="true" />
        {t("orders.count", { count: list.total })}
      </p>

      <DataTable
        columns={columns}
        rows={list.rows}
        getRowId={(order) => order.id}
        sort={list.sort}
        onSort={list.toggleSort}
        caption={t("orders.admin.tableCaption")}
        rowHref={(order) => `/account/orders/${order.number}`}
        empty={
          !hasFilters ? (
            <EmptyState
              icon={<PackageCheck />}
              title={t("orders.admin.caughtUpTitle")}
              description={t("orders.admin.caughtUpBody")}
              action={
                <Button variant="secondary" onClick={showAll}>
                  {t("orders.admin.showAll")}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<PackageSearch />}
              title={t("orders.noMatches.title")}
              description={t("orders.noMatches.body")}
              action={
                <Button variant="secondary" onClick={showAll}>
                  {t("orders.filter.clear")}
                </Button>
              }
            />
          )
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

      <FulfilmentDialog
        open={dialogOpen}
        order={targetOrder}
        action={target?.action ?? "ship"}
        onClose={() => setDialogOpen(false)}
      />
    </>
  );
}
