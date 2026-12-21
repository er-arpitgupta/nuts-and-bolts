import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Circle,
  ExternalLink,
  NotebookPen,
  PackageSearch,
  RotateCcw,
  Truck,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  EmptyState,
  Field,
  PageHeader,
  RemoteImg,
  Textarea,
  Timeline,
  buttonVariants,
  toast,
} from "@nb/ui";
import { formatAddress } from "@nb/commerce/account";
import { findBranch } from "@nb/commerce/location";
import { getCustomer } from "@/entities/customer";
import {
  orderActions,
  useOrder,
  useOrdersStore,
  type Order,
  type OrderEvent,
  type OrderStatus,
} from "@/entities/order";
import { nextStatuses } from "@/entities/order/model/admin";
import { OrderStatusBadge } from "./ui/filters";
import { ShipDialog } from "./ui/ShipDialog";
import { StatusDialog } from "./ui/StatusDialog";

const NOTE_MAX = 500;

function Totals({ order }: { order: Order }) {
  const { t, formatMoney } = useI18n();
  const { totals } = order;
  const rows: Array<[string, number, boolean?]> = [
    [t("orders.totals.subtotal"), totals.subtotal],
    ...(totals.discount
      ? [[t("orders.totals.discount"), -totals.discount] as [string, number]]
      : []),
    [t("orders.totals.delivery"), totals.shipping],
    ...(totals.giftWrap
      ? [[t("orders.totals.giftWrap"), totals.giftWrap] as [string, number]]
      : []),
    [t("orders.totals.tax"), totals.tax],
    ...(totals.giftCards
      ? [[t("orders.totals.giftCards"), -totals.giftCards] as [string, number]]
      : []),
    ...(totals.points ? [[t("orders.totals.points"), -totals.points] as [string, number]] : []),
  ];
  return (
    <dl className="flex flex-col gap-1.5 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-fg-muted">{label}</dt>
          <dd className="text-fg tabular-nums">
            {value === 0 ? t("common.free") : formatMoney(value)}
          </dd>
        </div>
      ))}
      <div className="mt-1 flex justify-between gap-4 border-t border-border pt-2 text-base font-semibold">
        <dt>{t("orders.totals.total")}</dt>
        <dd className="tabular-nums">{formatMoney(totals.total)}</dd>
      </div>
    </dl>
  );
}

function eventTone(type: OrderEvent["type"]) {
  if (type === "cancelled" || type === "return_rejected") return "danger" as const;
  if (type === "delivered" || type === "collected" || type === "refund_issued")
    return "success" as const;
  if (type === "note") return "neutral" as const;
  return "primary" as const;
}

function EventIcon({ type }: { type: OrderEvent["type"] }) {
  if (type === "cancelled") return <Ban />;
  if (type === "note") return <NotebookPen />;
  if (type === "tracking_added" || type === "shipped") return <Truck />;
  if (type.startsWith("return") || type === "refund_issued") return <RotateCcw />;
  if (type === "delivered" || type === "collected") return <CheckCircle2 />;
  return <Circle />;
}

function Section({
  title,
  children,
  actions,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Card>
      <CardHeader title={title} actions={actions} />
      <CardBody>{children}</CardBody>
    </Card>
  );
}

function OrderDetail({ order }: { order: Order }) {
  const { t, formatDate, formatDateTime, formatMoney } = useI18n();
  const customer = order.customerId ? getCustomer(order.customerId) : null;
  const returns = useOrdersStore(
    (state) => state.returns.filter((request) => request.orderNumber === order.number).length
  );
  const [shipMode, setShipMode] = useState<"ship" | "tracking" | null>(null);
  const [target, setTarget] = useState<OrderStatus | null>(null);
  const [note, setNote] = useState("");
  const next = nextStatuses(order);
  const store = order.fulfilment.storeId ? findBranch(order.fulfilment.storeId) : null;
  usePageMeta({ title: t("admin.order.title", { number: order.number }), noIndex: true });

  const addNote = (event: FormEvent) => {
    event.preventDefault();
    const text = note.trim();
    if (!text) return;
    orderActions.addNote(order.number, text.slice(0, NOTE_MAX));
    setNote("");
    toast.success(t("admin.order.noteAdded"));
  };

  const byLabel = (by: OrderEvent["by"]) => t(`admin.order.by.${by}`);

  return (
    <>
      <PageHeader
        back={{ to: "/admin/orders", label: t("admin.order.back") }}
        title={t("admin.order.title", { number: order.number })}
        badge={<OrderStatusBadge status={order.status} />}
        description={t("admin.order.placed", { date: formatDateTime(order.createdAt) })}
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section title={t("admin.order.actions")}>
            {next.length ? (
              <>
                <p className="mb-3 text-sm text-fg-muted">{t("admin.order.actionsHint")}</p>
                <div className="flex flex-wrap gap-2">
                  {next.map((status) => (
                    <Button
                      key={status}
                      variant={status === "cancelled" ? "ghost" : "primary"}
                      className={
                        status === "cancelled" ? "text-danger hover:text-danger" : undefined
                      }
                      icon={status === "shipped" ? <Truck aria-hidden="true" /> : undefined}
                      onClick={() =>
                        status === "shipped" ? setShipMode("ship") : setTarget(status)
                      }
                    >
                      {t("admin.order.moveTo", { status: t(`orders.status.${status}`) })}
                    </Button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-fg-muted">{t("admin.order.noActions")}</p>
            )}
          </Section>

          <Section title={t("admin.order.items")}>
            <ul className="flex flex-col divide-y divide-border">
              {order.lines.map((line) => (
                <li
                  key={`${line.productId}-${line.variantId ?? ""}`}
                  className="flex gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <RemoteImg
                    src={line.thumbnail}
                    alt=""
                    loading="lazy"
                    className="size-14 shrink-0 rounded-lg border border-border bg-surface-2 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-fg">{line.title}</p>
                    <p className="text-xs text-fg-subtle">
                      {[line.variantLabel, line.sku].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {line.gift && <Badge tone="accent">{t("orders.line.gift")}</Badge>}
                      {line.giftWrap && <Badge>{t("orders.line.giftWrap")}</Badge>}
                      {line.subscription && (
                        <Badge tone="info">{t("admin.order.subscription")}</Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-end text-sm">
                    <p className="text-fg-muted tabular-nums">
                      {t("admin.order.qtyPrice", {
                        count: line.quantity,
                        price: formatMoney(line.unitPrice),
                      })}
                    </p>
                    <p className="font-semibold text-fg tabular-nums">
                      {formatMoney(line.unitPrice * line.quantity)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-border pt-4 sm:ms-auto sm:max-w-xs">
              <Totals order={order} />
            </div>
          </Section>

          <Section title={t("admin.order.timeline")}>
            <form onSubmit={addNote} className="mb-6 flex flex-col gap-2">
              <Field label={t("admin.order.noteLabel")} hint={t("admin.order.noteHint")}>
                <Textarea
                  rows={2}
                  value={note}
                  maxLength={NOTE_MAX}
                  onChange={(event) => setNote(event.target.value)}
                />
              </Field>
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                className="self-end"
                disabled={!note.trim()}
              >
                {t("admin.order.addNote")}
              </Button>
            </form>
            <Timeline
              items={[...order.events].reverse().map((event, index) => ({
                id: `${event.at}-${index}`,
                title: t(`orders.event.${event.type}`),
                meta: t("admin.order.eventMeta", {
                  date: formatDateTime(event.at),
                  by: byLabel(event.by),
                }),
                body: event.note,
                icon: <EventIcon type={event.type} />,
                tone: eventTone(event.type),
              }))}
            />
          </Section>
        </div>

        <div className="flex flex-col gap-6">
          <Section title={t("admin.order.customer")}>
            <DescriptionList
              items={[
                {
                  term: t("common.name"),
                  details: customer?.name ?? order.shippingAddress?.name ?? t("admin.guest"),
                },
                {
                  term: t("common.email"),
                  details: (
                    <a href={`mailto:${order.email}`} className="text-primary hover:underline">
                      {order.email}
                    </a>
                  ),
                },
                ...(order.phone ? [{ term: t("common.phone"), details: order.phone }] : []),
                {
                  term: t("admin.order.account"),
                  details: customer ? (
                    <Link
                      to={`/admin/customers?q=${encodeURIComponent(customer.email)}`}
                      className="text-primary hover:underline"
                    >
                      {t("admin.order.viewCustomer")}
                    </Link>
                  ) : (
                    t("admin.order.guestCheckout")
                  ),
                },
              ]}
            />
          </Section>

          <Section title={t("admin.order.payment")}>
            <DescriptionList
              items={[
                {
                  term: t("admin.order.method"),
                  details: t(`payments.method.${order.payment.method}`),
                },
                ...(order.payment.detail
                  ? [{ term: t("common.details"), details: order.payment.detail }]
                  : []),
                {
                  term: t("admin.order.paymentStatus"),
                  details: t(`orders.payment.${order.payment.status}`),
                },
                ...(order.payment.instalments > 1
                  ? [
                      {
                        term: t("admin.order.instalmentsLabel"),
                        details: t("admin.order.instalments", { count: order.payment.instalments }),
                      },
                    ]
                  : []),
                ...(order.promotions.length
                  ? [
                      {
                        term: t("admin.order.promotions"),
                        details: order.promotions
                          .map((promotion) => promotion.code ?? promotion.id)
                          .join(", "),
                      },
                    ]
                  : []),
              ]}
            />
          </Section>

          <Section
            title={t("admin.order.fulfilment")}
            actions={
              order.fulfilment.method !== "click_collect" && order.status !== "cancelled" ? (
                <Button variant="ghost" size="sm" onClick={() => setShipMode("tracking")}>
                  {order.tracking ? t("admin.order.editTracking") : t("admin.order.addTracking")}
                </Button>
              ) : undefined
            }
          >
            <DescriptionList
              items={[
                {
                  term: t("admin.order.method"),
                  details: t(`orders.fulfilment.${order.fulfilment.method}`),
                },
                ...(store
                  ? [
                      {
                        term: t("admin.order.collectFrom"),
                        details: `${store.name}, ${store.city}`,
                      },
                    ]
                  : order.shippingAddress
                    ? [
                        {
                          term: t("admin.order.shipTo"),
                          details: formatAddress(order.shippingAddress),
                        },
                      ]
                    : []),
                ...(order.fulfilment.slot
                  ? [
                      {
                        term: t("admin.order.slot"),
                        details: t("orders.detail.slot", {
                          date: formatDate(order.fulfilment.slot.date),
                          window: order.fulfilment.slot.window,
                        }),
                      },
                    ]
                  : []),
                ...(order.fulfilment.estimatedDelivery
                  ? [
                      {
                        term: t("admin.order.estimated"),
                        details: formatDate(order.fulfilment.estimatedDelivery),
                      },
                    ]
                  : []),
                {
                  term: t("admin.order.tracking"),
                  details: order.tracking ? (
                    <a
                      href={order.tracking.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      {order.tracking.carrier} {order.tracking.number}
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">{t("blog.post.newTab")}</span>
                    </a>
                  ) : (
                    t("admin.order.noTracking")
                  ),
                },
              ]}
            />
            {order.giftMessage && (
              <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm text-fg-muted">
                <span className="block text-xs font-medium text-fg">
                  {t("admin.order.giftMessage")}
                </span>
                {order.giftMessage}
              </p>
            )}
          </Section>

          {returns > 0 && (
            <Link
              to={`/admin/returns?q=${encodeURIComponent(order.number)}&tab=all`}
              className={buttonVariants({ variant: "secondary", className: "justify-between" })}
            >
              <span className="inline-flex items-center gap-2">
                <RotateCcw aria-hidden="true" />
                {t("admin.order.returns", { count: returns })}
              </span>
              <ArrowRight className="flip-rtl" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <ShipDialog
        open={shipMode !== null}
        mode={shipMode ?? "ship"}
        order={order}
        onClose={() => setShipMode(null)}
      />
      <StatusDialog order={order} status={target} onClose={() => setTarget(null)} />
    </>
  );
}

/** One order in the back office: lines, totals, payment, fulfilment, status workflow and notes. */
export default function AdminOrderDetailPage() {
  const { orderNumber } = useParams();
  const { t } = useI18n();
  const order = useOrder(orderNumber);
  if (!order)
    return (
      <EmptyState
        titleAs="h1"
        icon={<PackageSearch />}
        title={t("admin.order.notFound.title")}
        description={t("admin.order.notFound.body")}
        action={
          <Link to="/admin/orders" className={buttonVariants({})}>
            {t("admin.order.back")}
          </Link>
        }
      />
    );
  return <OrderDetail order={order} />;
}
