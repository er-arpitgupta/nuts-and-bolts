import { Link } from "react-router";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { DataTable, EmptyState, Money, type Column } from "@nb/ui";
import { OrderStatusBadge, type Order } from "@/entities/order";
import { OrderNumberLink } from "@/pages/orders/ui/OrderCells";

/** The five latest orders with status and total. */
export function DashboardRecentOrders({
  orders,
  showBuyer,
  className,
}: {
  orders: Order[];
  showBuyer: boolean;
  className?: string;
}) {
  const { t, formatDate } = useI18n();
  const columns: Array<Column<Order>> = [
    {
      id: "number",
      header: t("orders.col.number"),
      cell: (order) => <OrderNumberLink order={order} />,
    },
    {
      id: "date",
      header: t("orders.col.date"),
      cell: (order) => (
        <time dateTime={order.createdAt} className="whitespace-nowrap">
          {formatDate(order.createdAt)}
        </time>
      ),
    },
    ...(showBuyer
      ? [{ id: "buyer", header: t("orders.col.placedBy"), cell: (order: Order) => order.buyerName }]
      : []),
    {
      id: "status",
      header: t("orders.col.status"),
      cell: (order) => <OrderStatusBadge status={order.status} />,
    },
    {
      id: "total",
      header: t("orders.col.total"),
      align: "end",
      cell: (order) => <Money value={order.totals.total} className="font-medium" />,
    },
  ];

  return (
    <section
      aria-labelledby="dashboard-recent"
      className={cn("flex min-w-0 flex-col gap-3", className)}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="dashboard-recent" className="text-base font-semibold text-fg">
          {t("dashboard.recent.title")}
        </h2>
        <Link
          to="/account/orders"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          {t("common.viewAll")}
          <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
        </Link>
      </div>
      <DataTable
        columns={columns}
        rows={orders}
        getRowId={(order) => order.id}
        caption={t("dashboard.recent.caption")}
        rowHref={(order) => `/account/orders/${order.number}`}
        empty={
          <EmptyState
            compact
            icon={<ShoppingBag />}
            title={t("dashboard.recent.empty")}
            description={t("dashboard.recent.emptyBody")}
            action={
              <Link to="/products" className="text-sm font-medium text-primary hover:underline">
                {t("orders.empty.cta")}
              </Link>
            }
          />
        }
      />
    </section>
  );
}
