import { useMemo } from "react";
import { Link } from "react-router";
import { Download, ListFilter, PackageSearch, ShoppingBag } from "lucide-react";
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
  SegmentedControl,
  buttonVariants,
  toast,
  type Column,
} from "@nb/ui";
import {
  ORDER_STATUSES,
  OrderStatusBadge,
  ordersInScope,
  useOrders,
  type Order,
} from "@/entities/order";
import { usePermissions } from "@/entities/user";
import { dateRangeChip, selectionChips } from "./model/filter-chips";
import {
  ORDER_SCOPES,
  ORDER_SORTERS,
  csvFileName,
  exportOrdersCsv,
  matchesOrderFilters,
  orderSearchText,
  type OrderListScope,
} from "./model/orders-list";
import { ActiveFilterChips } from "./ui/ActiveFilterChips";
import { DateRangeFilter } from "./ui/DateRangeFilter";
import { MultiSelectFilter } from "./ui/MultiSelectFilter";
import { OrderItemsCell, OrderNumberLink, PoCell } from "./ui/OrderCells";

export default function OrdersPage() {
  const i18n = useI18n();
  const { t, tOr, formatDate } = i18n;
  const { user, can } = usePermissions();
  const canCompany = can("viewCompanyOrders");
  usePageMeta({ title: t("orders.title"), noIndex: true });

  const orders = useOrders();
  const rows = useMemo(
    () => ordersInScope(orders, user, canCompany ? "company" : "mine"),
    [orders, user, canCompany]
  );
  const userId = user?.id;
  const list = useDataList(rows, {
    persistKey: "orders",
    searchText: orderSearchText,
    sorters: ORDER_SORTERS,
    defaultSort: { id: "date", dir: "desc" },
    filters: {
      status: param.list(),
      from: param.string(),
      to: param.string(),
      scope: param.enum(ORDER_SCOPES, canCompany ? "company" : "mine"),
    },
    filterFn: (order, query) =>
      (!canCompany || query.scope === "company" || order.userId === userId) &&
      matchesOrderFilters(order, query),
  });
  const { query, setQuery } = list;
  const companyView = canCompany && query.scope === "company";

  const scopeRows = useMemo(
    () => (companyView ? rows : rows.filter((order) => order.userId === userId)),
    [rows, companyView, userId]
  );
  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const order of scopeRows) counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    return counts;
  }, [scopeRows]);

  const hasFilters = Boolean(query.q || query.status.length || query.from || query.to);
  const clearFilters = () => setQuery({ q: "", status: [], from: "", to: "" });
  const chips = [
    ...selectionChips(
      "status",
      query.status,
      (status) => tOr(`orders.status.${status}`, status),
      (status) => setQuery({ status })
    ),
    ...dateRangeChip(i18n, query.from, query.to, () => setQuery({ from: "", to: "" })),
  ];

  const exportCsv = () => {
    downloadText(csvFileName("orders", new Date()), exportOrdersCsv(list.filtered, t));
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
    ...(companyView
      ? [
          {
            id: "placedBy",
            header: t("orders.col.placedBy"),
            cell: (order: Order) => order.buyerName,
          },
        ]
      : []),
    { id: "po", header: t("orders.col.po"), cell: (order) => <PoCell po={order.poNumber} /> },
    {
      id: "items",
      header: t("orders.col.items"),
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
  ];

  const header = (
    <PageHeader
      title={t("orders.title")}
      description={t("orders.description")}
      actions={
        canCompany && (
          <SegmentedControl<OrderListScope>
            label={t("orders.scope.label")}
            value={query.scope}
            onValueChange={(scope) => setQuery({ scope })}
            options={[
              { value: "mine", label: t("orders.scope.mine") },
              { value: "company", label: t("orders.scope.company") },
            ]}
          />
        )
      }
    />
  );

  if (!scopeRows.length) {
    return (
      <>
        {header}
        <EmptyState
          icon={<ShoppingBag />}
          title={t("orders.empty.title")}
          description={t("orders.empty.body")}
          action={
            <Link to="/products" className={buttonVariants()}>
              {t("orders.empty.cta")}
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
            label={t("orders.searchLabel")}
            placeholder={t("orders.searchPlaceholder")}
          />
        }
        filters={
          <>
            <MultiSelectFilter
              label={t("orders.filter.status")}
              groupLabel={t("orders.filter.statusLabel")}
              icon={<ListFilter />}
              value={query.status}
              onChange={(status) => setQuery({ status })}
              options={ORDER_STATUSES.map((status) => ({
                value: status,
                label: t(`orders.status.${status}`),
                count: statusCounts.get(status) ?? 0,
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
        chips={
          chips.length ? <ActiveFilterChips filters={chips} onClear={clearFilters} /> : undefined
        }
      />

      <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
        {t("orders.count", { count: list.total })}
      </p>

      <DataTable
        columns={columns}
        rows={list.rows}
        getRowId={(order) => order.id}
        sort={list.sort}
        onSort={list.toggleSort}
        caption={t("orders.tableCaption")}
        rowHref={(order) => `/account/orders/${order.number}`}
        empty={
          <EmptyState
            icon={<PackageSearch />}
            title={t("orders.noMatches.title")}
            description={t("orders.noMatches.body")}
            action={
              hasFilters && (
                <Button variant="secondary" onClick={clearFilters}>
                  {t("orders.filter.clear")}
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
