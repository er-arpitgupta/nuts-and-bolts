import { useMemo } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CreditCard,
  Gift,
  Heart,
  LifeBuoy,
  MapPin,
  Repeat,
  RotateCcw,
  Star,
  Truck,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { firstName } from "@nb/commerce/account";
import { Card, CardHeader, PageHeader, Progress, buttonVariants } from "@nb/ui";
import { pointsToMoney, parseDay } from "@/entities/cart";
import { useCurrentCustomer } from "@/entities/customer";
import { useLoyalty } from "@/entities/loyalty";
import { useCustomerOrders, useCustomerReturns } from "@/entities/order";
import { useCustomerSubscriptions } from "@/entities/subscription";
import { useWishlistCount } from "@/entities/wishlist";
import { ProductImage } from "@/entities/product";
import { OrderStatusBadge } from "@/widgets/order-details/OrderParts";

const OPEN_RETURNS = ["requested", "approved", "received"];

export default function AccountOverviewPage() {
  const { t, formatDate, formatMoney } = useI18n();
  usePageMeta({ title: t("account.metaTitle"), noIndex: true });
  const customer = useCurrentCustomer()!;
  const orders = useCustomerOrders(customer.id);
  const returns = useCustomerReturns(customer.id);
  const loyalty = useLoyalty(customer.id);
  const subscriptions = useCustomerSubscriptions(customer.id);
  const wishlistCount = useWishlistCount();
  const recent = useMemo(
    () => [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3),
    [orders]
  );
  const active = subscriptions.filter((subscription) => subscription.status === "active");
  const openReturns = returns.filter((request) => OPEN_RETURNS.includes(request.status)).length;
  const tierLabel = t(`loyalty.tier.${loyalty.tier}`);

  const links = [
    { to: "/order-status", label: t("account.overview.link.track"), icon: Truck },
    { to: "/account/returns", label: t("account.overview.link.returns"), icon: RotateCcw },
    { to: "/account/addresses", label: t("account.overview.link.addresses"), icon: MapPin },
    { to: "/account/payments", label: t("account.overview.link.payments"), icon: CreditCard },
    { to: "/gift-cards", label: t("account.overview.link.giftCards"), icon: Gift },
    { to: "/help", label: t("account.overview.link.help"), icon: LifeBuoy },
  ];

  return (
    <>
      <PageHeader
        title={t("account.overview.title", { name: firstName(customer.name) })}
        description={t("account.overview.description")}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Link
          to="/account/loyalty"
          className="group flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-raised md:col-span-2"
        >
          <span className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-medium text-fg-muted">
              <Star className="size-4 text-accent" aria-hidden="true" />
              {t("account.overview.rewards")} · {t("loyalty.currentTier", { tier: tierLabel })}
            </span>
            <ArrowRight
              className="size-4 flip-rtl text-fg-subtle transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
          </span>
          <span className="text-3xl font-semibold tracking-tight text-fg tabular-nums">
            {t("account.overview.points", { count: loyalty.balance })}
          </span>
          <span className="text-sm text-fg-muted">
            {t("account.overview.pointsValue", {
              value: formatMoney(pointsToMoney(loyalty.balance)),
            })}
          </span>
          {loyalty.next ? (
            <span className="flex flex-col gap-1.5">
              <Progress
                value={loyalty.next.percent}
                label={t("loyalty.progressLabel", {
                  tier: t(`loyalty.tier.${loyalty.next.tier.id}`),
                })}
              />
              <span className="text-xs text-fg-subtle">
                {t("loyalty.progress", {
                  points: loyalty.next.remaining,
                  tier: t(`loyalty.tier.${loyalty.next.tier.id}`),
                })}
              </span>
            </span>
          ) : (
            <span className="text-xs text-fg-subtle">{t("loyalty.top")}</span>
          )}
        </Link>
        <div className="grid gap-4">
          <Link
            to="/wishlist"
            className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card transition-shadow hover:shadow-raised"
          >
            <span
              className="grid size-10 place-items-center rounded-xl bg-danger-soft text-danger"
              aria-hidden="true"
            >
              <Heart className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-fg">
                {t("account.overview.wishlist")}
              </span>
              <span className="block text-xs text-fg-muted">
                {t("account.overview.wishlistCount", { count: wishlistCount })}
              </span>
            </span>
          </Link>
          <Link
            to="/account/subscriptions"
            className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card transition-shadow hover:shadow-raised"
          >
            <span
              className="grid size-10 place-items-center rounded-xl bg-info-soft text-info"
              aria-hidden="true"
            >
              <Repeat className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-fg">
                {t("account.overview.subscriptions")}
              </span>
              <span className="block text-xs text-fg-muted">
                {t("account.overview.subscriptionsCount", { count: active.length })}
                {active[0] && (
                  <>
                    {" "}
                    ·{" "}
                    {t("account.overview.nextDelivery", {
                      date: formatDate(parseDay(active[0].nextDelivery)),
                    })}
                  </>
                )}
              </span>
            </span>
          </Link>
          <Link
            to="/account/returns"
            className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card transition-shadow hover:shadow-raised"
          >
            <span
              className="grid size-10 place-items-center rounded-xl bg-warning-soft text-warning"
              aria-hidden="true"
            >
              <RotateCcw className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-fg">
                {t("account.overview.link.returns")}
              </span>
              <span className="block text-xs text-fg-muted">
                {t("account.overview.returnsOpen", { count: openReturns })}
              </span>
            </span>
          </Link>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader
          title={t("account.overview.recentOrders")}
          actions={
            orders.length > 0 && (
              <Link
                to="/account/orders"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                {t("account.overview.viewAllOrders")}
                <ArrowRight className="flip-rtl" aria-hidden="true" />
              </Link>
            )
          }
        />
        {recent.length === 0 ? (
          <div className="flex flex-col items-start gap-3 p-5">
            <p className="text-sm text-fg-muted">{t("account.overview.noOrders")}</p>
            <Link to="/products" className={buttonVariants({ size: "sm" })}>
              {t("orders.empty.cta")}
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-border px-5 pb-2">
            {recent.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-4 py-4">
                <div className="flex -space-x-3 rtl:space-x-reverse" aria-hidden="true">
                  {order.lines.slice(0, 3).map((line, index) => (
                    <ProductImage
                      key={`${line.productId}-${index}`}
                      product={{ id: line.productId, title: line.title, thumbnail: line.thumbnail }}
                      className="w-12 rounded-full ring-2 ring-surface"
                    />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/account/orders/${order.number}`}
                    className="font-mono text-sm font-medium text-fg hover:text-primary hover:underline"
                  >
                    {order.number}
                  </Link>
                  <p className="text-xs text-fg-muted">
                    {t("orders.card.placed", { date: formatDate(order.createdAt) })} ·{" "}
                    {formatMoney(order.totals.total)}
                  </p>
                </div>
                <OrderStatusBadge status={order.status} />
                {order.tracking && (
                  <a
                    href={order.tracking.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    <Truck aria-hidden="true" />
                    {t("orders.tracking.open", { carrier: order.tracking.carrier })}
                    <span className="sr-only">{t("orders.tracking.newTab")}</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section aria-labelledby="quick-links" className="mt-6">
        <h2 id="quick-links" className="mb-3 text-base font-semibold text-fg">
          {t("account.overview.quickLinks")}
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {links.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className="flex h-full items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-fg shadow-xs transition-colors hover:border-primary/40 hover:bg-primary-soft/40"
              >
                <link.icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
