import { useMemo, useState } from "react";
import { CheckCheck, PartyPopper } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { Badge, Button, Checkbox, EmptyState, PageHeader, Tabs } from "@nb/ui";
import { useOrders, type Order } from "@/entities/order";
import { useCompanies, useCurrentUser } from "@/entities/user";
import { useNow } from "@/pages/orders/model/useNow";
import { DecisionDialog, type Decision } from "@/pages/orders/ui/DecisionDialog";
import { approvalHistory, pendingApprovals } from "./model/approvals";
import { ApprovalHistory } from "./ui/ApprovalHistory";
import { BulkApproveDialog } from "./ui/BulkApproveDialog";
import { PendingApprovalCard } from "./ui/PendingApprovalCard";

const TABS = ["pending", "history"] as const;
type Tab = (typeof TABS)[number];
const TAB_SCHEMA = { tab: param.enum(TABS, "pending") };

export default function ApprovalsPage() {
  const { t, formatNumber } = useI18n();
  const user = useCurrentUser();
  const companies = useCompanies();
  const orders = useOrders();
  const now = useNow();
  const [{ tab }, setUrlState] = useUrlState(TAB_SCHEMA);
  usePageMeta({ title: t("approvals.title"), noIndex: true });

  const pending = useMemo(() => pendingApprovals(orders, user), [orders, user]);
  const history = useMemo(() => approvalHistory(orders, user), [orders, user]);
  const showCompany = Boolean(user?.isSuperAdmin);
  const companyName = (id: string) => companies.find((company) => company.id === id)?.name ?? null;

  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const selectedIds = pending.filter((order) => selected.has(order.id)).map((order) => order.id);
  const allSelected = pending.length > 0 && selectedIds.length === pending.length;
  const toggle = (orderId: string, checked: boolean) => {
    const next = new Set(selected);
    if (checked) next.add(orderId);
    else next.delete(orderId);
    setSelected(next);
  };

  const [decision, setDecision] = useState<{ orderId: string; decision: Decision } | null>(null);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const decisionOrder = decision
    ? (orders.find((order) => order.id === decision.orderId) ?? null)
    : null;
  const decide = (order: Order, next: Decision) => {
    setDecision({ orderId: order.id, decision: next });
    setDecisionOpen(true);
  };
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkIds, setBulkIds] = useState<string[]>([]);
  const startBulk = () => {
    setBulkIds(selectedIds);
    setBulkOpen(true);
  };

  const pendingContent = pending.length ? (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-2/60 px-4 py-2.5">
        <Checkbox
          label={t("approvals.selectAll")}
          checked={allSelected}
          onChange={() =>
            setSelected(allSelected ? new Set() : new Set(pending.map((order) => order.id)))
          }
        />
        <div className="flex items-center gap-3">
          <span className="text-sm text-fg-muted" aria-live="polite">
            {t("approvals.waitingCount", { count: pending.length })}
          </span>
          <Button
            size="sm"
            icon={<CheckCheck />}
            disabled={!selectedIds.length}
            onClick={startBulk}
          >
            {t("approvals.bulk.approve", { count: selectedIds.length })}
          </Button>
        </div>
      </div>
      <ul className="flex flex-col gap-4" aria-label={t("approvals.tabs.pending")}>
        {pending.map((order) => (
          <PendingApprovalCard
            key={order.id}
            order={order}
            companyName={showCompany ? companyName(order.companyId) : null}
            now={now}
            selected={selected.has(order.id)}
            onSelectedChange={(checked) => toggle(order.id, checked)}
            onDecide={decide}
          />
        ))}
      </ul>
    </div>
  ) : (
    <EmptyState
      icon={<PartyPopper />}
      title={t("approvals.empty.title")}
      description={t("approvals.empty.body")}
    />
  );

  return (
    <>
      <PageHeader title={t("approvals.title")} description={t("approvals.description")} />

      <Tabs<Tab>
        label={t("approvals.tabs.label")}
        value={tab}
        onValueChange={(next) => setUrlState({ tab: next })}
        tabs={[
          {
            value: "pending",
            label: t("approvals.tabs.pending"),
            badge: pending.length ? (
              <Badge tone="danger" className="px-1.5 py-0">
                {formatNumber(pending.length)}
              </Badge>
            ) : undefined,
            content: pendingContent,
          },
          {
            value: "history",
            label: t("approvals.tabs.history"),
            content: <ApprovalHistory orders={history} />,
          },
        ]}
      />

      <DecisionDialog
        open={decisionOpen}
        order={decisionOrder}
        decision={decision?.decision ?? "approve"}
        onClose={() => setDecisionOpen(false)}
        onDone={(order) => toggle(order.id, false)}
      />
      <BulkApproveDialog
        open={bulkOpen}
        orderIds={bulkIds}
        onClose={() => setBulkOpen(false)}
        onDone={() => setSelected(new Set())}
      />
    </>
  );
}
