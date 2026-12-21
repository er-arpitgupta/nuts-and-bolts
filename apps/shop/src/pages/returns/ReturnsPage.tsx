import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router";
import { Printer, RotateCcw } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { useDataList } from "@nb/platform/hooks/useDataList";
import { param } from "@nb/platform/hooks/useUrlState";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  SegmentedControl,
  buttonVariants,
  type Tone,
} from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import { maskGiftCardCode, useGiftCardStore } from "@/entities/gift-card";
import {
  RETURN_WINDOW_DAYS,
  useCustomerReturns,
  useOrdersStore,
  type ReturnRequest,
  type ReturnStatus,
} from "@/entities/order";
import { ProductImage, useColorLabel, variantLabel } from "@/entities/product";
import { variantParts } from "@/widgets/order-details/order-view";
import { returnItems } from "./model/label";
import { ReturnLabelDialog } from "./ui/ReturnLabelDialog";

const STATUS_TONE: Record<ReturnStatus, Tone> = {
  requested: "info",
  approved: "primary",
  rejected: "danger",
  received: "accent",
  refunded: "success",
};
const SHOW = ["all", "open", "closed"] as const;
const OPEN: readonly ReturnStatus[] = ["requested", "approved", "received"];

export default function ReturnsPage() {
  const { t, formatDate, formatMoney } = useI18n();
  usePageMeta({ title: t("returns.title"), noIndex: true });
  const location = useLocation();
  const customer = useCurrentCustomer()!;
  const returns = useCustomerReturns(customer.id);
  const orders = useOrdersStore((state) => state.orders);
  const giftCards = useGiftCardStore((state) => state.cards);
  const colorLabel = useColorLabel();
  const created = (location.state as { created?: string } | null)?.created ?? null;
  const [labelFor, setLabelFor] = useState<string | null>(created);
  const list = useDataList(returns, {
    persistKey: "account-returns",
    searchText: (request) => `${request.number} ${request.orderNumber}`,
    sorters: { date: (a, b) => a.createdAt.localeCompare(b.createdAt) },
    defaultSort: { id: "date", dir: "desc" },
    filters: { show: param.enum(SHOW, "all") },
    filterFn: (request, query) =>
      query.show === "all" || (query.show === "open") === OPEN.includes(request.status),
  });
  const orderOf = useMemo(() => new Map(orders.map((order) => [order.number, order])), [orders]);
  const labelRequest = returns.find((request) => request.id === labelFor) ?? null;
  const createdRequest = returns.find((request) => request.id === created) ?? null;

  const exchangeText = (request: ReturnRequest) => {
    if (!request.exchangeVariantId) return null;
    const { color, size } = variantParts(request.exchangeVariantId);
    return variantLabel({ color, size }, colorLabel);
  };

  const header = <PageHeader title={t("returns.title")} description={t("returns.description")} />;
  if (!returns.length)
    return (
      <>
        {header}
        <EmptyState
          icon={<RotateCcw />}
          title={t("returns.emptyTitle")}
          description={t("returns.emptyBody", { days: RETURN_WINDOW_DAYS })}
          action={
            <Link to="/account/orders" className={buttonVariants({})}>
              {t("returns.viewOrders")}
            </Link>
          }
        />
      </>
    );

  return (
    <>
      {header}
      {createdRequest && (
        <Alert
          tone="success"
          title={t("returns.new.done", { number: createdRequest.number })}
          className="mb-5"
          action={
            <Button
              size="sm"
              variant="secondary"
              icon={<Printer aria-hidden="true" />}
              onClick={() => setLabelFor(createdRequest.id)}
            >
              {t("returns.card.label")}
            </Button>
          }
        />
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<(typeof SHOW)[number]>
          label={t("returns.filter.label")}
          value={list.query.show}
          onValueChange={(show) => list.setQuery({ show })}
          options={SHOW.map((value) => ({ value, label: t(`returns.filter.${value}`) }))}
        />
        <p className="text-sm text-fg-muted" aria-live="polite">
          {t("common.results", { count: list.total })}
        </p>
      </div>
      <ul className="flex flex-col gap-4">
        {list.rows.map((request) => {
          const order = orderOf.get(request.orderNumber) ?? null;
          const card = giftCards.find((candidate) => candidate.returnNumber === request.number);
          const exchange = exchangeText(request);
          return (
            <li key={request.id}>
              <Card className="flex animate-fade-up flex-col gap-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-mono font-semibold text-fg">{request.number}</h2>
                    <p className="text-sm text-fg-muted">
                      <Link
                        to={`/account/orders/${request.orderNumber}`}
                        className="text-primary hover:underline"
                      >
                        {t("returns.card.order", { number: request.orderNumber })}
                      </Link>
                      {" · "}
                      {t("returns.card.requested", { date: formatDate(request.createdAt) })}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[request.status]} dot>
                    {t(`returns.status.${request.status}`)}
                  </Badge>
                </div>
                <ul className="flex flex-col gap-2" aria-label={t("returns.card.items")}>
                  {returnItems(request, order).map((item) => (
                    <li key={item.key} className="flex items-center gap-3 text-sm">
                      <ProductImage
                        product={{
                          id: item.productId,
                          title: item.title,
                          thumbnail: item.thumbnail,
                        }}
                        className="w-12 shrink-0"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-fg">{item.title}</span>
                        <span className="block text-xs text-fg-muted">
                          {t("orders.line.qty", { count: item.quantity })} ·{" "}
                          {t(`returns.reason.${item.reason}`)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm">
                  <div className="flex flex-col gap-0.5 text-fg-muted">
                    <span>
                      {exchange
                        ? t("returns.card.exchange", { variant: exchange })
                        : t(`returns.refundMethod.${request.refundMethod}`)}
                      {" · "}
                      {t(`returns.dropOff.${request.dropOff}`)}
                    </span>
                    {request.refundAmount !== null && (
                      <span className="font-medium text-fg">
                        {t("returns.card.refund", { amount: formatMoney(request.refundAmount) })}
                      </span>
                    )}
                    {card && (
                      <span className="font-medium text-success">
                        {t("returns.card.storeCredit", {
                          amount: formatMoney(card.balance),
                          code: maskGiftCardCode(card.code),
                        })}
                      </span>
                    )}
                  </div>
                  {(request.status === "requested" || request.status === "approved") && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Printer aria-hidden="true" />}
                      onClick={() => setLabelFor(request.id)}
                    >
                      {t("returns.card.label")}
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      <Pagination
        className="mt-4"
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
      />
      {labelRequest && (
        <ReturnLabelDialog
          request={labelRequest}
          order={orderOf.get(labelRequest.orderNumber) ?? null}
          open
          onClose={() => setLabelFor(null)}
        />
      )}
    </>
  );
}
