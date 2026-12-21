import { useMemo } from "react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { PageHeader, SegmentedControl } from "@nb/ui";
import { useInvoiceStore } from "@/entities/invoice";
import { availableCredit, ordersInScope, useOrders } from "@/entities/order";
import { useQuotes } from "@/entities/quote";
import { firstName, useCurrentCompany, usePermissions } from "@/entities/user";
import { useBuyAgain } from "@/pages/orders/model/useBuyAgain";
import { useNow } from "@/pages/orders/model/useNow";
import {
  approvalsWaiting,
  attentionItems,
  dashboardInvoices,
  dashboardOrders,
  dashboardQuotes,
  monthlySpend,
  openOrderCount,
  ownPendingOrders,
  quotesReady,
  spendSummary,
  unpaidInvoices,
  type DashboardScope,
} from "./model/dashboard";
import { DashboardAttention } from "./ui/DashboardAttention";
import { DashboardKpis } from "./ui/DashboardKpis";
import { DashboardQuickActions } from "./ui/DashboardQuickActions";
import { DashboardRecentOrders } from "./ui/DashboardRecentOrders";
import { DashboardSpendChart } from "./ui/DashboardSpendChart";

const SCOPES = ["mine", "company"] as const;
const COMPANY_FIRST = { scope: param.enum(SCOPES, "company") };
const MINE_FIRST = { scope: param.enum(SCOPES, "mine") };

const greetingKey = (hour: number) =>
  hour < 12
    ? "dashboard.greeting.morning"
    : hour < 18
      ? "dashboard.greeting.afternoon"
      : "dashboard.greeting.evening";

export default function DashboardPage() {
  const { t } = useI18n();
  const { user, can } = usePermissions();
  const company = useCurrentCompany();
  const orders = useOrders();
  const invoices = useInvoiceStore((state) => state.invoices);
  const quotes = useQuotes();
  const now = useNow();
  const buyAgain = useBuyAgain();
  const canCompany = can("viewCompanyOrders");
  const canApprove = can("approveOrders");
  const [{ scope: requestedScope }, setUrlState] = useUrlState(
    canCompany ? COMPANY_FIRST : MINE_FIRST,
    {
      persistKey: "dashboard",
    }
  );
  const scope: DashboardScope = canCompany ? requestedScope : "mine";
  usePageMeta({ title: t("dashboard.title"), noIndex: true });

  const data = useMemo(() => {
    const scopedOrders = dashboardOrders(orders, user, scope);
    const scopedInvoices = dashboardInvoices(invoices, user, scope);
    const scopedQuotes = dashboardQuotes(quotes, user, scope);
    const unpaid = unpaidInvoices(scopedInvoices, now);
    return {
      spend: spendSummary(scopedOrders, now),
      months: monthlySpend(scopedOrders, now, 6),
      open: openOrderCount(scopedOrders),
      toApprove: approvalsWaiting(orders, user).length,
      awaiting: ownPendingOrders(orders, user).length,
      quotesReady: quotesReady(scopedQuotes, now).length,
      unpaidCount: unpaid.outstanding.length,
      overdueCount: unpaid.overdue.length,
      recent: scopedOrders.slice(0, 5),
      attention: attentionItems({
        orders,
        invoices: scopedInvoices,
        quotes: scopedQuotes,
        user,
        now,
      }),
      lastOrder: ordersInScope(orders, user, "mine")[0] ?? null,
    };
  }, [orders, invoices, quotes, user, scope, now]);
  const credit = useMemo(
    () => availableCredit(company, invoices, orders, now),
    [company, invoices, orders, now]
  );

  if (!user) return null;

  const ordersHref = (status?: string) => {
    const search = new URLSearchParams();
    if (status) search.set("status", status);
    if (canCompany) search.set("scope", scope);
    const query = search.toString();
    return query ? `/account/orders?${query}` : "/account/orders";
  };

  return (
    <>
      <PageHeader
        title={t(greetingKey(now.getHours()), { name: firstName(user.name) })}
        description={company ? t("dashboard.subtitle", { company: company.name }) : undefined}
        actions={
          canCompany && (
            <SegmentedControl<DashboardScope>
              label={t("dashboard.scope.label")}
              value={scope}
              onValueChange={(next) => setUrlState({ scope: next }, { replace: true })}
              options={[
                { value: "mine", label: t("dashboard.scope.mine") },
                { value: "company", label: t("dashboard.scope.company") },
              ]}
            />
          )
        }
      />

      <DashboardKpis
        ordersHref={ordersHref}
        data={{
          month: data.spend.month,
          yearToDate: data.spend.yearToDate,
          open: data.open,
          approvals: canApprove
            ? { kind: "toApprove", count: data.toApprove }
            : { kind: "awaiting", count: data.awaiting },
          quotesReady: data.quotesReady,
          credit,
          unpaidCount: data.unpaidCount,
          overdueCount: data.overdueCount,
        }}
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <DashboardSpendChart months={data.months} className="xl:col-span-2" />
        <DashboardAttention items={data.attention} now={now} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <DashboardRecentOrders
          orders={data.recent}
          showBuyer={scope === "company"}
          className="xl:col-span-2"
        />
        <DashboardQuickActions
          lastOrder={data.lastOrder}
          onBuyAgain={(order) => buyAgain(order, { openDrawer: true })}
        />
      </div>
    </>
  );
}
