import { Link } from "react-router";
import { ArrowRight, Building2, Check, Clock, FileText, StickyNote, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Badge, Button, Card, Money, Progress } from "@nb/ui";
import type { Order } from "@/entities/order";
import { UserAvatar } from "@/entities/user";
import { amountOverLimit } from "@/pages/orders/model/order-detail";
import { pastReference } from "@/pages/orders/model/useNow";
import type { Decision } from "@/pages/orders/ui/DecisionDialog";

const PREVIEW_LINES = 3;

/** One order waiting for a decision: buyer, total against their limit, products, PO, notes and actions. */
export function PendingApprovalCard({
  order,
  companyName,
  now,
  selected,
  onSelectedChange,
  onDecide,
}: {
  order: Order;
  companyName: string | null;
  now: Date;
  selected: boolean;
  onSelectedChange: (selected: boolean) => void;
  onDecide: (order: Order, decision: Decision) => void;
}) {
  const { t, formatRelative, formatDateTime, formatMoney } = useI18n();
  const limit = order.approval.limit;
  const over = amountOverLimit(order);
  const titleId = `approval-${order.id}-title`;
  const hidden = order.lines.length - PREVIEW_LINES;

  return (
    <li>
      <Card
        className={cn(
          "flex animate-fade-up flex-col gap-4 p-4 transition-[border-color,box-shadow] sm:p-5",
          selected && "border-primary ring-2 ring-primary/20"
        )}
      >
        <div className="flex flex-wrap items-start gap-3">
          <input
            type="checkbox"
            checked={selected}
            onChange={(event) => onSelectedChange(event.target.checked)}
            aria-label={t("approvals.card.select", { number: order.number })}
            className="mt-1 size-4 shrink-0 cursor-pointer"
          />
          <div className="min-w-0 flex-1">
            <h3 id={titleId} className="font-semibold text-fg">
              <Link
                to={`/account/orders/${order.number}`}
                className="hover:text-primary hover:underline"
              >
                {order.number}
              </Link>
            </h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-subtle">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden="true" />
                <time dateTime={order.createdAt} title={formatDateTime(order.createdAt)}>
                  {t("approvals.card.placed", {
                    time: formatRelative(order.createdAt, pastReference(order.createdAt, now)),
                  })}
                </time>
              </span>
              {companyName && (
                <span className="inline-flex items-center gap-1">
                  <Building2 className="size-3.5" aria-hidden="true" />
                  {companyName}
                </span>
              )}
            </p>
          </div>
          <div className="text-end">
            <Money value={order.totals.total} className="block text-xl font-semibold text-fg" />
            {over > 0 && (
              <Badge tone="danger" className="mt-1">
                {t("approvals.card.over", { amount: formatMoney(over) })}
              </Badge>
            )}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex items-center gap-3">
            <UserAvatar user={{ name: order.buyerName }} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-fg">{order.buyerName}</p>
              <p className="truncate text-xs text-fg-subtle">{order.buyerEmail}</p>
              {limit !== null ? (
                <div className="mt-2">
                  <Progress
                    value={limit}
                    max={order.totals.total}
                    tone="warning"
                    label={t("approvals.card.withinLimit")}
                    className="h-1.5"
                  />
                  <p className="mt-1 text-xs text-fg-muted">
                    {t("approvals.card.limit", { amount: formatMoney(limit) })}
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-xs text-fg-muted">{t("approvals.card.noLimit")}</p>
              )}
            </div>
          </div>

          <div className="min-w-0 text-sm">
            <p className="mb-1 text-xs font-medium text-fg-subtle">
              {t("approvals.card.products", { count: order.lines.length })}
            </p>
            <ul className="flex flex-col gap-0.5">
              {order.lines.slice(0, PREVIEW_LINES).map((line) => (
                <li key={line.productId} className="truncate text-fg">
                  {t("approvals.card.line", { quantity: line.quantity, title: line.title })}
                </li>
              ))}
            </ul>
            {hidden > 0 && (
              <p className="text-xs text-fg-subtle">
                {t("approvals.card.more", { count: hidden })}
              </p>
            )}
          </div>
        </div>

        {(order.poNumber || order.notes) && (
          <div className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3 text-sm">
            <p className="flex items-center gap-2 text-fg-muted">
              <FileText className="size-4 shrink-0" aria-hidden="true" />
              {order.poNumber ? (
                <span className="font-mono text-fg">
                  {t("approvals.card.po", { po: order.poNumber })}
                </span>
              ) : (
                t("approvals.card.noPo")
              )}
            </p>
            {order.notes && (
              <p className="flex items-start gap-2 text-fg">
                <StickyNote className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <span className="whitespace-pre-line">{order.notes}</span>
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Button icon={<Check />} onClick={() => onDecide(order, "approve")}>
            {t("approvals.approve")}
          </Button>
          <Button variant="secondary" icon={<X />} onClick={() => onDecide(order, "reject")}>
            {t("approvals.reject")}
          </Button>
          <Link
            to={`/account/orders/${order.number}`}
            className="ms-auto inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {t("approvals.card.view")}
            <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
          </Link>
        </div>
      </Card>
    </li>
  );
}
