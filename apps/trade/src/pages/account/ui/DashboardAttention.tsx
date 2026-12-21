import type { ReactNode } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  ChevronRight,
  ClipboardCheck,
  Hourglass,
  MessageSquareQuote,
  PartyPopper,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Card, CardHeader, EmptyState } from "@nb/ui";
import { pastReference } from "@/pages/orders/model/useNow";
import type { AttentionItem } from "../model/dashboard";

const TONE = {
  approval: "bg-warning-soft text-warning",
  overdue: "bg-danger-soft text-danger",
  quote: "bg-success-soft text-success",
  pending: "bg-info-soft text-info",
} as const;

/** "Needs your attention": approvals, overdue invoices, quotes to review and own pending orders. */
export function DashboardAttention({
  items,
  now,
  className,
}: {
  items: AttentionItem[];
  now: Date;
  className?: string;
}) {
  const { t, formatMoney, formatRelative, formatDate } = useI18n();

  const describe = (
    item: AttentionItem
  ): { to: string; icon: ReactNode; title: string; meta: string } => {
    switch (item.kind) {
      case "approval":
        return {
          to: `/account/orders/${item.order.number}`,
          icon: <ClipboardCheck />,
          title: t("dashboard.attention.approval", { number: item.order.number }),
          meta: t("dashboard.attention.approvalMeta", {
            buyer: item.order.buyerName,
            total: formatMoney(item.order.totals.total),
          }),
        };
      case "overdue":
        return {
          to: `/account/invoices/${item.invoice.id}`,
          icon: <AlertTriangle />,
          title: t("dashboard.attention.overdue", { number: item.invoice.number }),
          meta: t("dashboard.attention.overdueMeta", {
            amount: formatMoney(item.invoice.amount),
            time: formatRelative(item.invoice.dueAt, now.getTime()),
          }),
        };
      case "quote":
        return {
          to: `/account/quotes/${item.quote.id}`,
          icon: <MessageSquareQuote />,
          title: t("dashboard.attention.quote", { number: item.quote.number }),
          meta: item.quote.validUntil
            ? t("dashboard.attention.quoteMeta", { date: formatDate(item.quote.validUntil) })
            : "",
        };
      case "pending":
        return {
          to: `/account/orders/${item.order.number}`,
          icon: <Hourglass />,
          title: t("dashboard.attention.pending", { number: item.order.number }),
          meta: t("dashboard.attention.pendingMeta", {
            time: formatRelative(item.order.createdAt, pastReference(item.order.createdAt, now)),
          }),
        };
    }
  };

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader title={t("dashboard.attention.title")} />
      {items.length ? (
        <ul className="flex flex-col gap-1 p-3">
          {items.map((item) => {
            const { to, icon, title, meta } = describe(item);
            return (
              <li key={item.id}>
                <Link
                  to={to}
                  className="group flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2"
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-4",
                      TONE[item.kind]
                    )}
                    aria-hidden="true"
                  >
                    {icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium break-words text-fg">
                      {title}
                    </span>
                    {meta && <span className="block text-xs text-fg-muted">{meta}</span>}
                  </span>
                  <ChevronRight
                    className="size-4 shrink-0 flip-rtl text-fg-subtle transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="p-4">
          <EmptyState
            compact
            icon={<PartyPopper />}
            title={t("dashboard.attention.emptyTitle")}
            description={t("dashboard.attention.emptyBody")}
            className="border-none bg-transparent"
          />
        </div>
      )}
    </Card>
  );
}
