import { useState } from "react";
import { Link } from "react-router";
import { Check, PackageCheck, RotateCcw, Undo2, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useDataList } from "@nb/platform/hooks/useDataList";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param } from "@nb/platform/hooks/useUrlState";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  RemoteImg,
  SearchField,
  Tabs,
  toast,
  type Tone,
} from "@nb/ui";
import { getCustomer } from "@/entities/customer";
import {
  useOrdersStore,
  type Order,
  type ReturnRequest,
  type ReturnStatus,
} from "@/entities/order";
import {
  lineForReturn,
  receiveReturn,
  refundableAmount,
  returnValue,
} from "@/entities/order/model/admin-returns";
import { RefundDialog, ReturnDecisionDialog } from "./ui/ReturnDialogs";

const TABS = ["open", "active", "closed", "all"] as const;
type Tab = (typeof TABS)[number];
const TAB_STATUSES: Record<Tab, readonly ReturnStatus[] | null> = {
  open: ["requested"],
  active: ["approved", "received"],
  closed: ["refunded", "rejected"],
  all: null,
};
const STATUS_TONE: Record<ReturnStatus, Tone> = {
  requested: "warning",
  approved: "info",
  received: "primary",
  refunded: "success",
  rejected: "neutral",
};

const SORTERS = {
  date: (a: ReturnRequest, b: ReturnRequest) => a.createdAt.localeCompare(b.createdAt),
};

function ReturnCard({
  request,
  order,
  onDecide,
  onRefund,
}: {
  request: ReturnRequest;
  order: Order | undefined;
  onDecide: (decision: "approve" | "reject") => void;
  onRefund: () => void;
}) {
  const { t, formatDate, formatMoney } = useI18n();
  const customer = request.customerId ? getCustomer(request.customerId) : null;
  const rejection = [...request.events].reverse().find((event) => event.type === "return_rejected");
  const value = order ? returnValue(order, request) : null;

  return (
    <li>
      <Card className="flex animate-fade-up flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-fg">{request.number}</h2>
              <Badge tone={STATUS_TONE[request.status]} dot>
                {t(`admin.returns.status.${request.status}`)}
              </Badge>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-fg-muted">
              <span>{t("admin.returns.requestedOn", { date: formatDate(request.createdAt) })}</span>
              <span aria-hidden="true">·</span>
              <Link
                to={`/admin/orders/${request.orderNumber}`}
                className="font-medium text-primary hover:underline"
              >
                {t("admin.returns.order", { number: request.orderNumber })}
              </Link>
            </p>
            <p className="text-sm text-fg-muted">
              {customer?.name ?? order?.email ?? t("admin.guest")}
            </p>
          </div>
          {value !== null && (
            <p className="text-sm text-fg-muted">
              {request.status === "refunded" && request.refundAmount !== null
                ? t("admin.returns.refundedAmount", { amount: formatMoney(request.refundAmount) })
                : t("admin.returns.value", { amount: formatMoney(value) })}
            </p>
          )}
        </div>

        <ul className="flex flex-col gap-2">
          {request.lines.map((item) => {
            const line = order ? lineForReturn(order, item) : null;
            return (
              <li
                key={`${item.productId}-${item.variantId ?? ""}`}
                className="flex items-center gap-3 rounded-xl bg-surface-2/60 p-2.5"
              >
                {line && (
                  <RemoteImg
                    src={line.thumbnail}
                    alt=""
                    loading="lazy"
                    className="size-11 shrink-0 rounded-lg bg-surface object-contain"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">
                    {line?.title ?? item.productId}
                  </p>
                  <p className="text-xs text-fg-subtle">
                    {t("admin.returns.lineDetail", {
                      count: item.quantity,
                      reason: t(`admin.returns.reason.${item.reason}`),
                    })}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-fg-subtle">{t("admin.returns.outcome")}</dt>
            <dd className="text-fg">
              {request.exchangeVariantId
                ? t("admin.returns.exchange")
                : t(`admin.returns.refundMethod.${request.refundMethod}`)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-fg-subtle">{t("admin.returns.dropOff")}</dt>
            <dd className="text-fg">{t(`admin.returns.dropOffMethod.${request.dropOff}`)}</dd>
          </div>
          {request.comment && (
            <div className="sm:col-span-3">
              <dt className="text-xs text-fg-subtle">{t("admin.returns.comment")}</dt>
              <dd className="text-fg italic">{request.comment}</dd>
            </div>
          )}
          {rejection?.note && (
            <div className="sm:col-span-3">
              <dt className="text-xs text-fg-subtle">{t("admin.returns.declineReason")}</dt>
              <dd className="text-fg">{rejection.note}</dd>
            </div>
          )}
        </dl>

        {(request.status === "requested" ||
          request.status === "approved" ||
          request.status === "received") && (
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            {request.status === "requested" && (
              <>
                <Button icon={<Check aria-hidden="true" />} onClick={() => onDecide("approve")}>
                  {t("admin.returns.approve")}
                </Button>
                <Button
                  variant="ghost"
                  icon={<X aria-hidden="true" />}
                  onClick={() => onDecide("reject")}
                  className="text-danger hover:text-danger"
                >
                  {t("admin.returns.reject")}
                </Button>
              </>
            )}
            {request.status === "approved" && (
              <Button
                variant="secondary"
                icon={<PackageCheck aria-hidden="true" />}
                onClick={() => {
                  if (receiveReturn(request.id))
                    toast.success(t("admin.returns.received", { number: request.number }));
                }}
              >
                {t("admin.returns.receive")}
              </Button>
            )}
            {request.status !== "requested" && (
              <Button
                variant={request.status === "received" ? "primary" : "secondary"}
                icon={<Undo2 aria-hidden="true" />}
                onClick={onRefund}
              >
                {t("admin.returns.refund")}
              </Button>
            )}
          </div>
        )}
      </Card>
    </li>
  );
}

/** Return requests: approve or decline, confirm receipt and refund (the customer is notified). */
export default function AdminReturnsPage() {
  const { t } = useI18n();
  const returns = useOrdersStore((state) => state.returns);
  const orders = useOrdersStore((state) => state.orders);
  const [decision, setDecision] = useState<{
    request: ReturnRequest;
    kind: "approve" | "reject";
  } | null>(null);
  const [refunding, setRefunding] = useState<ReturnRequest | null>(null);
  usePageMeta({ title: t("admin.returns.title"), noIndex: true });
  const orderOf = (request: ReturnRequest) =>
    orders.find((order) => order.number === request.orderNumber);

  const list = useDataList(returns, {
    persistKey: "admin-returns",
    searchText: (request) => {
      const order = orderOf(request);
      return [
        request.number,
        request.orderNumber,
        order?.email ?? "",
        request.customerId ? (getCustomer(request.customerId)?.name ?? "") : "",
        ...(order?.lines.map((line) => line.title) ?? []),
      ].join(" ");
    },
    sorters: SORTERS,
    defaultSort: { id: "date", dir: "desc" },
    filters: { tab: param.enum(TABS, "open") },
    filterFn: (request, query) => {
      const statuses = TAB_STATUSES[query.tab];
      return !statuses || statuses.includes(request.status);
    },
  });
  const { query, setQuery } = list;
  const countOf = (tab: Tab) => {
    const statuses = TAB_STATUSES[tab];
    return statuses
      ? returns.filter((request) => statuses.includes(request.status)).length
      : returns.length;
  };
  const refundOrder = refunding ? orderOf(refunding) : undefined;

  return (
    <>
      <PageHeader title={t("admin.returns.title")} description={t("admin.returns.description")} />
      <Tabs
        label={t("admin.returns.tabsLabel")}
        value={query.tab}
        onValueChange={(tab) => setQuery({ tab })}
        className="mb-4"
        tabs={TABS.map((tab) => ({
          value: tab,
          label: t(`admin.returns.tab.${tab}`),
          badge: (
            <Badge tone={tab === "open" && countOf(tab) ? "warning" : "neutral"}>
              {countOf(tab)}
            </Badge>
          ),
        }))}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SearchField
          value={query.q}
          onChange={(q) => setQuery({ q })}
          label={t("admin.returns.searchLabel")}
          placeholder={t("admin.returns.searchPlaceholder")}
        />
        <p className="text-sm text-fg-muted" aria-live="polite">
          {t("admin.returns.count", { count: list.total })}
        </p>
      </div>

      {list.rows.length ? (
        <ul className="flex flex-col gap-4">
          {list.rows.map((request) => (
            <ReturnCard
              key={request.id}
              request={request}
              order={orderOf(request)}
              onDecide={(kind) => setDecision({ request, kind })}
              onRefund={() => setRefunding(request)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<RotateCcw />}
          title={t("admin.returns.empty.title")}
          description={t("admin.returns.empty.body")}
        />
      )}

      <Pagination
        className="mt-4"
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
      />

      <ReturnDecisionDialog
        request={decision?.request ?? null}
        decision={decision?.kind ?? "approve"}
        onClose={() => setDecision(null)}
      />
      <RefundDialog
        request={refunding}
        defaultAmount={refunding && refundOrder ? returnValue(refundOrder, refunding) : 0}
        maxAmount={
          refunding && refundOrder ? refundableAmount(refundOrder, returns, refunding.id) : 0
        }
        onClose={() => setRefunding(null)}
      />
    </>
  );
}
