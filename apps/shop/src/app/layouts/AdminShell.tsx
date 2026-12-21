import { Link, NavLink, Outlet } from "react-router";
import {
  BarChart3,
  ExternalLink,
  LayoutDashboard,
  MessageSquareText,
  Package,
  RotateCcw,
  Store,
  TicketPercent,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useCurrentCustomer } from "@/entities/customer";
import { useOrdersStore } from "@/entities/order";
import { useReviewStore } from "@/entities/review";

interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  /** Items waiting for the operator. */
  pending?: number;
}

/** Counts shown next to the navigation: orders to fulfil, returns to review, content to moderate. */
function usePendingCounts() {
  const toFulfil = useOrdersStore(
    (state) =>
      state.orders.filter((order) => order.status === "confirmed" || order.status === "processing")
        .length
  );
  const returns = useOrdersStore(
    (state) => state.returns.filter((request) => request.status === "requested").length
  );
  const moderation = useReviewStore(
    (state) =>
      state.reviews.filter((review) => review.status === "pending").length +
      state.questions.filter((question) => question.status === "pending").length
  );
  return { toFulfil, returns, moderation };
}

/** Back-office frame: operator navigation with pending counts, and a way back to the shop. */
export default function AdminShell() {
  const { t } = useI18n();
  const operator = useCurrentCustomer();
  const pending = usePendingCounts();
  const items: AdminNavItem[] = [
    { to: "/admin", label: t("admin.nav.dashboard"), icon: LayoutDashboard, end: true },
    { to: "/admin/orders", label: t("admin.nav.orders"), icon: Package, pending: pending.toFulfil },
    {
      to: "/admin/returns",
      label: t("admin.nav.returns"),
      icon: RotateCcw,
      pending: pending.returns,
    },
    {
      to: "/admin/reviews",
      label: t("admin.nav.reviews"),
      icon: MessageSquareText,
      pending: pending.moderation,
    },
    { to: "/admin/promotions", label: t("admin.nav.promotions"), icon: TicketPercent },
    { to: "/admin/customers", label: t("admin.nav.customers"), icon: Users },
    { to: "/admin/analytics", label: t("admin.nav.analytics"), icon: BarChart3 },
  ];
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
      isActive
        ? "bg-primary-soft text-primary-soft-fg"
        : "text-fg-muted hover:bg-surface-2 hover:text-fg"
    );

  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-32 lg:self-start">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-soft-fg"
            aria-hidden="true"
          >
            <Store className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-fg">{t("admin.title")}</p>
            {operator && (
              <p className="truncate text-xs text-fg-subtle">
                {t("admin.signedInAs", { name: operator.name })}
              </p>
            )}
          </div>
        </div>
        <nav aria-label={t("admin.nav.label")}>
          <ul className="-mx-4 scrollbar-none flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
            {items.map((item) => (
              <li key={item.to} className="shrink-0">
                <NavLink to={item.to} end={item.end} className={linkClass}>
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.pending ? (
                    <span className="rounded-full bg-primary px-1.5 text-[0.6875rem] font-semibold text-primary-fg tabular-nums">
                      <span aria-hidden="true">{item.pending}</span>
                      <span className="sr-only">
                        {t("admin.nav.pending", { count: item.pending })}
                      </span>
                    </span>
                  ) : null}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <Link
          to="/"
          className="hidden items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg lg:flex"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          {t("admin.viewShop")}
        </Link>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
