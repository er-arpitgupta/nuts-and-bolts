import { useMemo } from "react";
import { Link } from "react-router";
import { ArrowRight, ListFilter, PackageSearch, ShoppingBag, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { useDataList } from "@nb/platform/hooks/useDataList";
import { param } from "@nb/platform/hooks/useUrlState";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ListToolbar,
  PageHeader,
  Pagination,
  SearchField,
  Select,
  buttonVariants,
} from "@nb/ui";
import { parseDay } from "@/entities/cart";
import { useCurrentCustomer } from "@/entities/customer";
import { ORDER_STATUSES, useCustomerOrders, type Order } from "@/entities/order";
import { ProductImage } from "@/entities/product";
import { OrderStatusBadge } from "@/widgets/order-details/OrderParts";
import {
  ORDER_SORTERS,
  ORDER_SORTS,
  matchesOrderFilters,
  orderSearchText,
  statusCounts,
  type OrderSort,
} from "./model/orders-list";
import { DateRangeFilter, MultiSelectFilter } from "./ui/Filters";

function OrderCard({ order }: { order: Order }) {
  const { t, formatDate, formatMoney } = useI18n();
  const units = order.lines.reduce((sum, line) => sum + line.quantity, 0);
  const visible = order.lines.slice(0, 4);
  return (
    <li>
      <Card className="flex animate-fade-up flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              to={`/account/orders/${order.number}`}
              className="font-mono font-semibold text-fg hover:text-primary hover:underline"
              aria-label={t("orders.card.view", { number: order.number })}
            >
              {order.number}
            </Link>
            <p className="text-sm text-fg-muted">
              <time dateTime={order.createdAt}>
                {t("orders.card.placed", { date: formatDate(order.createdAt) })}
              </time>
              {" · "}
              {t("common.items", { count: units })}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <ul className="flex gap-2" aria-label={t("orders.detail.items")}>
            {visible.map((line, index) => (
              <li key={`${line.productId}-${index}`} className="w-14">
                <ProductImage
                  product={{ id: line.productId, title: line.title, thumbnail: line.thumbnail }}
                />
              </li>
            ))}
            {order.lines.length > visible.length && (
              <li className="grid w-14 place-items-center rounded-xl bg-surface-2 text-xs font-medium text-fg-muted">
                {t("orders.card.moreItems", { count: order.lines.length - visible.length })}
              </li>
            )}
          </ul>
          <div className="ms-auto text-end">
            <p className="text-xs text-fg-subtle">{t("orders.totals.total")}</p>
            <p className="text-lg font-semibold text-fg tabular-nums">
              {formatMoney(order.totals.total)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <p className="text-sm text-fg-muted">
            {order.fulfilment.method === "click_collect"
              ? t(`orders.fulfilment.${order.fulfilment.method}`)
              : order.fulfilment.estimatedDelivery &&
                  !["delivered", "cancelled", "returned", "partially_returned"].includes(
                    order.status
                  )
                ? t("orders.card.arriving", {
                    date: formatDate(order.fulfilment.estimatedDelivery),
                  })
                : t(`orders.fulfilment.${order.fulfilment.method}`)}
          </p>
          <div className="flex flex-wrap gap-2">
            {order.tracking && (
              <a
                href={order.tracking.url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <Truck aria-hidden="true" />
                {t("orders.tracking.open", { carrier: order.tracking.carrier })}
                <span className="sr-only">{t("orders.tracking.newTab")}</span>
              </a>
            )}
            <Link
              to={`/account/orders/${order.number}`}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              {t("common.viewDetails")}
              <ArrowRight className="flip-rtl" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Card>
    </li>
  );
}

export default function OrdersPage() {
  const { t, formatDate } = useI18n();
  usePageMeta({ title: t("orders.title"), noIndex: true });
  const customer = useCurrentCustomer()!;
  const orders = useCustomerOrders(customer.id);
  const counts = useMemo(() => statusCounts(orders), [orders]);
  const list = useDataList(orders, {
    persistKey: "account-orders",
    searchText: orderSearchText,
    sorters: ORDER_SORTERS,
    defaultSort: { id: "newest", dir: "asc" },
    filters: { status: param.list(), from: param.string(), to: param.string() },
    filterFn: matchesOrderFilters,
  });
  const { query, setQuery } = list;
  const hasFilters = Boolean(query.q || query.status.length || query.from || query.to);
  const clearFilters = () => setQuery({ q: "", status: [], from: "", to: "" });

  const header = <PageHeader title={t("orders.title")} description={t("orders.description")} />;
  if (!orders.length)
    return (
      <>
        {header}
        <EmptyState
          icon={<ShoppingBag />}
          title={t("orders.empty.title")}
          description={t("orders.empty.body")}
          action={
            <Link to="/products" className={buttonVariants({})}>
              {t("orders.empty.cta")}
            </Link>
          }
        />
      </>
    );

  const chips = [
    ...query.status.map((status) => ({
      key: status,
      label: t(`orders.status.${status as Order["status"]}`),
      remove: () => setQuery({ status: query.status.filter((item) => item !== status) }),
    })),
    ...(query.from || query.to
      ? [
          {
            key: "date",
            label:
              query.from && query.to
                ? t("orders.chip.range", {
                    from: formatDate(parseDay(query.from)),
                    to: formatDate(parseDay(query.to)),
                  })
                : query.from
                  ? t("orders.chip.from", { date: formatDate(parseDay(query.from)) })
                  : t("orders.chip.to", { date: formatDate(parseDay(query.to)) }),
            remove: () => setQuery({ from: "", to: "" }),
          },
        ]
      : []),
  ];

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
              options={ORDER_STATUSES.filter((status) => counts.get(status)).map((status) => ({
                value: status,
                label: t(`orders.status.${status}`),
                count: counts.get(status) ?? 0,
              }))}
            />
            <DateRangeFilter
              from={query.from}
              to={query.to}
              onChange={(range) => setQuery(range)}
            />
            <Select<OrderSort>
              aria-label={t("orders.sort.label")}
              value={query.sort as OrderSort}
              onValueChange={(sort) => setQuery({ sort })}
              options={ORDER_SORTS.map((sort) => ({
                value: sort,
                label: t(`orders.sort.${sort}`),
              }))}
              className="w-44"
            />
          </>
        }
        chips={
          chips.length ? (
            <>
              {chips.map((chip) => (
                <Chip
                  key={chip.key}
                  onRemove={chip.remove}
                  removeLabel={t("orders.chip.remove", { label: chip.label })}
                >
                  {chip.label}
                </Chip>
              ))}
              <Button variant="link" size="sm" onClick={clearFilters}>
                {t("orders.filter.clear")}
              </Button>
            </>
          ) : undefined
        }
      />
      <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
        {t("orders.count", { count: list.total })}
      </p>
      {list.total === 0 ? (
        <EmptyState
          compact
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
      ) : (
        <ul className="flex flex-col gap-4" aria-label={t("orders.listLabel")}>
          {list.rows.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </ul>
      )}
      <Pagination
        className="mt-4"
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
      />
    </>
  );
}
