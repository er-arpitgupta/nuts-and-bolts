import type { ReactNode } from "react";
import { Link } from "react-router";
import { ListChecks, MessageSquarePlus, RotateCcw, Zap } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Card, CardBody, CardHeader } from "@nb/ui";
import type { Order } from "@/entities/order";

const tileClass =
  "group flex h-full w-full cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-3.5 text-start transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary-soft/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:border-border disabled:hover:bg-surface";

function TileContent({ icon, title, hint }: { icon: ReactNode; title: string; hint: string }) {
  return (
    <>
      <span
        className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-soft-fg transition-colors group-hover:bg-primary group-hover:text-primary-fg [&_svg]:size-4.5"
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-fg">{title}</span>
        <span className="block text-xs text-fg-muted">{hint}</span>
      </span>
    </>
  );
}

/** Shortcuts: quick order, buy the last order again, requisition lists and a new quote. */
export function DashboardQuickActions({
  lastOrder,
  onBuyAgain,
  className,
}: {
  lastOrder: Order | null;
  onBuyAgain: (order: Order) => void;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader title={t("dashboard.actions.title")} />
      <CardBody className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <Link to="/quick-order" className={tileClass}>
          <TileContent
            icon={<Zap />}
            title={t("dashboard.actions.quickOrder")}
            hint={t("dashboard.actions.quickOrderHint")}
          />
        </Link>
        <button
          type="button"
          className={tileClass}
          disabled={!lastOrder}
          onClick={() => lastOrder && onBuyAgain(lastOrder)}
        >
          <TileContent
            icon={<RotateCcw />}
            title={t("dashboard.actions.buyAgain")}
            hint={
              lastOrder
                ? t("dashboard.actions.buyAgainHint", { number: lastOrder.number })
                : t("dashboard.actions.buyAgainNone")
            }
          />
        </button>
        <Link to="/account/lists" className={tileClass}>
          <TileContent
            icon={<ListChecks />}
            title={t("dashboard.actions.lists")}
            hint={t("dashboard.actions.listsHint")}
          />
        </Link>
        <Link to="/account/quotes/new" className={tileClass}>
          <TileContent
            icon={<MessageSquarePlus />}
            title={t("dashboard.actions.quote")}
            hint={t("dashboard.actions.quoteHint")}
          />
        </Link>
      </CardBody>
    </Card>
  );
}
