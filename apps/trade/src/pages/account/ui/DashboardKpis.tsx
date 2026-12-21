import type { ReactNode } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  Hourglass,
  MessageSquareQuote,
  PackageOpen,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Badge, Card, Money, Progress, Stat } from "@nb/ui";

const linkClass =
  "group block rounded-2xl transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>div]:h-full [&>div]:transition-[border-color,box-shadow] [&>div]:hover:border-border-strong [&>div]:hover:shadow-pop";

function KpiLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={linkClass}>
      {children}
    </Link>
  );
}

interface DashboardKpiData {
  month: { amount: number; count: number };
  yearToDate: { amount: number; count: number };
  open: number;
  approvals: { kind: "toApprove" | "awaiting"; count: number };
  quotesReady: number;
  credit: { limit: number; available: number; outstanding: number; reserved: number };
  unpaidCount: number;
  overdueCount: number;
}

/** KPI cards: spend, open orders, approvals, quotes and the credit line. Each card links to its list. */
export function DashboardKpis({
  data,
  ordersHref,
}: {
  data: DashboardKpiData;
  ordersHref: (status?: string) => string;
}) {
  const { t, formatNumber, formatMoney } = useI18n();
  const { credit } = data;
  const used = Math.max(credit.limit - credit.available, 0);
  const usedShare = credit.limit > 0 ? used / credit.limit : 0;
  const approvalsTo =
    data.approvals.kind === "toApprove" ? "/account/approvals" : ordersHref("pending_approval");

  return (
    <section aria-label={t("dashboard.title")} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <KpiLink to={ordersHref()}>
        <Stat
          icon={<CalendarDays />}
          label={t("dashboard.kpi.month")}
          value={<Money value={data.month.amount} />}
          hint={t("dashboard.kpi.orders", { count: data.month.count })}
        />
      </KpiLink>
      <KpiLink to={ordersHref()}>
        <Stat
          icon={<TrendingUp />}
          tone="accent"
          label={t("dashboard.kpi.yearToDate")}
          value={<Money value={data.yearToDate.amount} />}
          hint={t("dashboard.kpi.orders", { count: data.yearToDate.count })}
        />
      </KpiLink>
      <KpiLink to={ordersHref("pending_approval,processing,shipped")}>
        <Stat
          icon={<PackageOpen />}
          tone="info"
          label={t("dashboard.kpi.open")}
          value={formatNumber(data.open)}
          hint={t("dashboard.kpi.openHint")}
        />
      </KpiLink>
      <KpiLink to={approvalsTo}>
        <Stat
          icon={data.approvals.kind === "toApprove" ? <ClipboardCheck /> : <Hourglass />}
          tone={data.approvals.count ? "warning" : "neutral"}
          label={t(
            data.approvals.kind === "toApprove"
              ? "dashboard.kpi.toApprove"
              : "dashboard.kpi.awaiting"
          )}
          value={formatNumber(data.approvals.count)}
          hint={t(
            data.approvals.kind === "toApprove"
              ? "dashboard.kpi.toApproveHint"
              : "dashboard.kpi.awaitingHint"
          )}
        />
      </KpiLink>
      <KpiLink to="/account/quotes">
        <Stat
          icon={<MessageSquareQuote />}
          tone={data.quotesReady ? "success" : "neutral"}
          label={t("dashboard.kpi.quotes")}
          value={formatNumber(data.quotesReady)}
          hint={t("dashboard.kpi.quotesHint")}
        />
      </KpiLink>
      <KpiLink to="/account/invoices">
        <Card className="flex items-start gap-4 p-5">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success [&_svg]:size-5"
            aria-hidden="true"
          >
            <Wallet />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-fg-muted">{t("dashboard.credit.title")}</p>
            {credit.limit > 0 ? (
              <>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-fg tabular-nums">
                  <Money value={credit.available} />
                </p>
                <p className="text-xs text-fg-subtle">
                  {t("dashboard.credit.of", { limit: formatMoney(credit.limit) })}
                </p>
                <Progress
                  value={used}
                  max={credit.limit}
                  tone={usedShare > 0.9 ? "danger" : usedShare > 0.7 ? "warning" : "success"}
                  label={t("dashboard.credit.used")}
                  className="mt-2.5 h-1.5"
                />
              </>
            ) : (
              <p className="mt-1 text-sm text-fg">{t("dashboard.credit.cardOnly")}</p>
            )}
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
              {t("dashboard.credit.outstanding", { count: data.unpaidCount })}
              {data.overdueCount > 0 && (
                <Badge tone="danger">
                  {t("dashboard.credit.overdue", { count: data.overdueCount })}
                </Badge>
              )}
            </p>
          </div>
          <ArrowRight
            className={cn(
              "mt-1 size-4 shrink-0 flip-rtl text-fg-subtle transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
            )}
            aria-hidden="true"
          />
        </Card>
      </KpiLink>
    </section>
  );
}
