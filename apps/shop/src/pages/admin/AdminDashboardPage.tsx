import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CircleDollarSign,
  MessageSquareText,
  Package,
  Receipt,
  RotateCcw,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Truck,
  Undo2,
  Users,
} from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import {
  BarChart,
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  RemoteImg,
  SegmentedControl,
  Stat,
  type Tone,
} from "@nb/ui";
import { useCustomersStore } from "@/entities/customer";
import { useOrdersStore } from "@/entities/order";
import {
  latestOrders,
  percentChange,
  reportPeriods,
  salesByDay,
  salesKpis,
  topProducts,
} from "@/entities/order/model/report";
import { useReviewStore } from "@/entities/review";
import { customerCounts } from "./model/customers";
import { OrderStatusBadge } from "./ui/filters";

const PERIODS = ["14", "30"] as const;
const schema = { days: param.enum(PERIODS, "30") };

function Change({ value, days }: { value: number | null; days: number }) {
  const { t, formatPercent } = useI18n();
  if (value === null) return <>{t("admin.kpi.noChange")}</>;
  const Icon = value >= 0 ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn("inline-flex items-center gap-1", value >= 0 ? "text-success" : "text-danger")}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {t("admin.kpi.change", {
        change: `${value >= 0 ? "+" : ""}${formatPercent(value)}`,
        days,
      })}
    </span>
  );
}

function AttentionLink({
  to,
  icon,
  tone,
  children,
}: {
  to: string;
  icon: ReactNode;
  tone: Tone;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-xl border border-border bg-surface p-3 text-sm font-medium text-fg transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-card"
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-4",
          tone === "warning" ? "bg-warning-soft text-warning" : "bg-surface-2 text-fg-muted"
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="flex-1">{children}</span>
      <ArrowRight className="size-4 flip-rtl text-fg-subtle" aria-hidden="true" />
    </Link>
  );
}

/** Back-office dashboard: sales KPIs, revenue per day, best sellers, latest orders and to-dos. */
export default function AdminDashboardPage() {
  const { t, formatMoney, formatNumber, formatPercent, formatDate } = useI18n();
  const [{ days: period }, setQuery] = useUrlState(schema);
  const days = Number(period);
  const [now] = useState(() => Date.now());
  const orders = useOrdersStore((state) => state.orders);
  const returns = useOrdersStore((state) => state.returns);
  const customers = useCustomersStore((state) => state.customers);
  const moderation = useReviewStore(
    (state) =>
      state.reviews.filter((review) => review.status === "pending").length +
      state.questions.filter((question) => question.status === "pending").length
  );
  usePageMeta({ title: t("admin.dashboard.title"), noIndex: true });

  const periods = useMemo(() => reportPeriods(days, now), [days, now]);
  const { current: currentRange, previous: previousRange } = periods;
  const current = useMemo(
    () => salesKpis(orders, returns, currentRange),
    [orders, returns, currentRange]
  );
  const previous = useMemo(
    () => salesKpis(orders, returns, previousRange),
    [orders, returns, previousRange]
  );
  const accounts = customerCounts(customers, currentRange);
  const series = useMemo(() => salesByDay(orders, days, now), [orders, days, now]);
  const best = useMemo(() => topProducts(orders, currentRange, 5), [orders, currentRange]);
  const recent = latestOrders(orders, 5);
  const toShip = orders.filter(
    (order) => order.status === "confirmed" || order.status === "processing"
  ).length;
  const toReview = returns.filter((request) => request.status === "requested").length;
  const total = series.reduce((sum, day) => sum + day.revenue, 0);

  const kpis = [
    {
      label: t("admin.kpi.revenue"),
      value: formatMoney(current.revenue),
      hint: <Change value={percentChange(current.revenue, previous.revenue)} days={days} />,
      icon: <CircleDollarSign />,
      tone: "primary" as Tone,
    },
    {
      label: t("admin.kpi.orders"),
      value: formatNumber(current.orders),
      hint: <Change value={percentChange(current.orders, previous.orders)} days={days} />,
      icon: <Receipt />,
      tone: "info" as Tone,
    },
    {
      label: t("admin.kpi.aov"),
      value: formatMoney(current.averageOrderValue),
      hint: t("admin.kpi.units", { count: current.units }),
      icon: <ShoppingBag />,
      tone: "accent" as Tone,
    },
    {
      label: t("admin.kpi.returnRate"),
      value: formatPercent(current.returnRate, 1),
      hint: t("admin.kpi.returnRateHint"),
      icon: <Undo2 />,
      tone: (current.returnRate > 0.15 ? "warning" : "success") as Tone,
    },
    {
      label: t("admin.kpi.customers"),
      value: formatNumber(accounts.total),
      hint: t("admin.kpi.newCustomers", { count: accounts.created }),
      icon: <Users />,
      tone: "neutral" as Tone,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("admin.dashboard.title")}
        description={t("admin.dashboard.description")}
        actions={
          <SegmentedControl
            label={t("admin.dashboard.period")}
            value={period}
            onValueChange={(value) => setQuery({ days: value })}
            options={PERIODS.map((value) => ({
              value,
              label: t("admin.dashboard.days", { count: Number(value) }),
            }))}
          />
        }
      />

      <section
        aria-label={t("admin.dashboard.kpis")}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5"
      >
        {kpis.map((kpi) => (
          <Stat
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            hint={kpi.hint}
            icon={kpi.icon}
            tone={kpi.tone}
            className="animate-fade-up"
          />
        ))}
      </section>

      <Card className="mt-6">
        <CardHeader
          title={t("admin.chart.title")}
          description={t("admin.chart.description")}
          actions={
            <span className="text-sm font-medium text-fg-muted tabular-nums">
              {t("admin.chart.total", { amount: formatMoney(total) })}
            </span>
          }
        />
        <CardBody>
          <BarChart
            label={t("admin.chart.label", {
              from: formatDate(series[0]!.date),
              to: formatDate(series.at(-1)!.date),
            })}
            data={series.map((day) => ({
              label: String(day.date.getDate()),
              value: day.revenue,
            }))}
            formatValue={(value) => formatMoney(value, { compact: true })}
            height={200}
          />
        </CardBody>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title={t("admin.attention.title")} />
          <CardBody className="flex flex-col gap-2">
            <AttentionLink
              to="/admin/orders?status=confirmed,processing"
              icon={<Truck />}
              tone={toShip ? "warning" : "neutral"}
            >
              {t("admin.attention.toShip", { count: toShip })}
            </AttentionLink>
            <AttentionLink
              to="/admin/returns"
              icon={<RotateCcw />}
              tone={toReview ? "warning" : "neutral"}
            >
              {t("admin.attention.returns", { count: toReview })}
            </AttentionLink>
            <AttentionLink
              to="/admin/reviews"
              icon={<MessageSquareText />}
              tone={moderation ? "warning" : "neutral"}
            >
              {t("admin.attention.moderation", { count: moderation })}
            </AttentionLink>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={t("admin.top.title")}
            description={t("admin.dashboard.days", { count: days })}
          />
          <CardBody>
            {best.length ? (
              <ol className="flex flex-col gap-3">
                {best.map((product, index) => (
                  <li key={product.productId} className="flex items-center gap-3">
                    <span className="w-4 text-sm font-semibold text-fg-subtle tabular-nums">
                      {index + 1}
                    </span>
                    <RemoteImg
                      src={product.thumbnail}
                      alt=""
                      loading="lazy"
                      className="size-11 shrink-0 rounded-lg border border-border bg-surface-2 object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-fg">{product.title}</p>
                      <p className="text-xs text-fg-subtle">
                        {t("admin.top.units", { count: product.units })}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-fg tabular-nums">
                      {formatMoney(product.revenue)}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-fg-muted">{t("admin.top.empty")}</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={t("admin.recent.title")}
            actions={
              <Link to="/admin/orders" className="text-sm font-medium text-primary hover:underline">
                {t("admin.recent.viewAll")}
              </Link>
            }
          />
          <CardBody>
            <ul className="flex flex-col divide-y divide-border">
              {recent.map((order) => (
                <li key={order.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <Package className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/admin/orders/${order.number}`}
                      className="block truncate text-sm font-medium text-fg hover:text-primary hover:underline"
                    >
                      {order.number}
                    </Link>
                    <p className="text-xs text-fg-subtle">{formatDate(order.createdAt)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-medium tabular-nums">
                      {formatMoney(order.totals.total)}
                    </span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
