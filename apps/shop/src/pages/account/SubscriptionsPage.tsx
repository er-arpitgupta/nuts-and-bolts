import { useState } from "react";
import { Link } from "react-router";
import { CalendarClock, Pause, Play, Repeat, SkipForward, XCircle } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { useMinuteClock } from "@nb/platform/hooks/useMinuteClock";
import { slugify } from "@nb/platform/lib/slug";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  PageHeader,
  Select,
  buttonVariants,
  toast,
  type Tone,
} from "@nb/ui";
import {
  SUBSCRIBE_DISCOUNT_PERCENT,
  SUBSCRIPTION_INTERVALS,
  parseDay,
  type SubscriptionInterval,
} from "@/entities/cart";
import { useCurrentCustomer } from "@/entities/customer";
import { ProductImage, productPath } from "@/entities/product";
import {
  REMINDER_DAYS,
  addInterval,
  daysUntil,
  subscriptionActions,
  useCustomerSubscriptions,
  useSubscriptionStore,
  type Subscription,
  type SubscriptionStatus,
} from "@/entities/subscription";

const STATUS_TONE: Record<SubscriptionStatus, Tone> = {
  active: "success",
  paused: "warning",
  cancelled: "neutral",
};

function SubscriptionCard({ subscription, now }: { subscription: Subscription; now: number }) {
  const { t, formatDate, formatMoney } = useI18n();
  const [cancelling, setCancelling] = useState(false);
  const active = subscription.status === "active";
  const cancelled = subscription.status === "cancelled";
  const days = daysUntil(subscription.nextDelivery, new Date(now));
  const next = () =>
    useSubscriptionStore.getState().subscriptions.find((item) => item.id === subscription.id)
      ?.nextDelivery ?? subscription.nextDelivery;
  const nextDate = (value: string) => formatDate(parseDay(value), "long");

  return (
    <li>
      <Card className="flex animate-fade-up flex-col gap-4 p-5 sm:flex-row">
        <Link
          to={productPath({ id: subscription.productId, slug: slugify(subscription.title) })}
          className="w-20 shrink-0"
          tabIndex={-1}
          aria-hidden="true"
        >
          <ProductImage
            product={{
              id: subscription.productId,
              title: subscription.title,
              thumbnail: subscription.thumbnail,
            }}
          />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-semibold text-fg">{subscription.title}</h2>
              <p className="text-sm text-fg-muted">
                {[subscription.variantLabel, t("orders.line.qty", { count: subscription.quantity })]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                ·{" "}
                {t("account.subscriptions.perDelivery", {
                  price: formatMoney(subscription.unitPrice * subscription.quantity),
                })}
              </p>
            </div>
            <Badge tone={STATUS_TONE[subscription.status]} dot>
              {t(`account.subscriptions.status.${subscription.status}`)}
            </Badge>
          </div>
          {!cancelled && (
            <p className="flex items-center gap-2 text-sm text-fg">
              <CalendarClock className="size-4 text-fg-subtle" aria-hidden="true" />
              {t("account.subscriptions.next", { date: nextDate(subscription.nextDelivery) })}
              {active && days >= 0 && (
                <span className="text-fg-muted">
                  ({t("account.subscriptions.inDays", { count: days })})
                </span>
              )}
            </p>
          )}
          {active && days >= 0 && days <= REMINDER_DAYS && (
            <Alert tone="info">{t("account.subscriptions.soon")}</Alert>
          )}
          {!cancelled && (
            <div className="flex flex-wrap items-end gap-3">
              <Field label={t("account.subscriptions.frequency")} className="w-48">
                <Select<SubscriptionInterval>
                  value={subscription.interval}
                  onValueChange={(interval) => {
                    subscriptionActions.changeInterval(subscription.id, interval);
                    toast.success(
                      t("account.subscriptions.intervalChanged", { date: nextDate(next()) })
                    );
                  }}
                  options={SUBSCRIPTION_INTERVALS.map((interval) => ({
                    value: interval,
                    label: t(`cart.subscription.${interval}`),
                  }))}
                />
              </Field>
              {active && (
                <Button
                  variant="secondary"
                  icon={<SkipForward aria-hidden="true" />}
                  onClick={() => {
                    subscriptionActions.skip(subscription.id);
                    toast.success(
                      t("account.subscriptions.skipped", {
                        date: nextDate(
                          addInterval(subscription.nextDelivery, subscription.interval)
                        ),
                      })
                    );
                  }}
                >
                  {t("account.subscriptions.skip")}
                </Button>
              )}
              {active ? (
                <Button
                  variant="ghost"
                  icon={<Pause aria-hidden="true" />}
                  onClick={() => {
                    subscriptionActions.pause(subscription.id);
                    toast.info(t("account.subscriptions.paused"));
                  }}
                >
                  {t("account.subscriptions.pause")}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  icon={<Play aria-hidden="true" />}
                  onClick={() => {
                    subscriptionActions.resume(subscription.id);
                    toast.success(t("account.subscriptions.resumed", { date: nextDate(next()) }));
                  }}
                >
                  {t("account.subscriptions.resume")}
                </Button>
              )}
              <Button
                variant="ghost"
                icon={<XCircle aria-hidden="true" />}
                className="text-danger hover:bg-danger-soft hover:text-danger"
                onClick={() => setCancelling(true)}
              >
                {t("account.subscriptions.cancel")}
              </Button>
            </div>
          )}
          <p className="text-xs text-fg-subtle">
            {t("account.subscriptions.started", { number: subscription.originOrderNumber })}
          </p>
        </div>
      </Card>
      <ConfirmDialog
        open={cancelling}
        onClose={() => setCancelling(false)}
        onConfirm={() => {
          subscriptionActions.cancel(subscription.id);
          setCancelling(false);
          toast.info(t("account.subscriptions.cancelled"));
        }}
        title={t("account.subscriptions.cancelTitle")}
        description={t("account.subscriptions.cancelBody", { name: subscription.title })}
        confirmLabel={t("account.subscriptions.cancel")}
      />
    </li>
  );
}

export default function SubscriptionsPage() {
  const { t, formatPercent } = useI18n();
  usePageMeta({ title: t("account.subscriptions.title"), noIndex: true });
  const customer = useCurrentCustomer()!;
  const subscriptions = useCustomerSubscriptions(customer.id);
  const now = useMinuteClock();

  return (
    <>
      <PageHeader
        title={t("account.subscriptions.title")}
        description={t("account.subscriptions.description")}
      />
      {subscriptions.length === 0 ? (
        <EmptyState
          icon={<Repeat />}
          title={t("account.subscriptions.emptyTitle")}
          description={t("account.subscriptions.emptyBody", {
            percent: formatPercent(SUBSCRIBE_DISCOUNT_PERCENT / 100),
          })}
          action={
            <Link to="/category/skin-care" className={buttonVariants({})}>
              {t("account.subscriptions.browse")}
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {subscriptions.map((subscription) => (
            <SubscriptionCard key={subscription.id} subscription={subscription} now={now} />
          ))}
        </ul>
      )}
    </>
  );
}
