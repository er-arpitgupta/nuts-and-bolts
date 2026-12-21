import { useState } from "react";
import { Link } from "react-router";
import { BellRing, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Badge, Button, EmptyState, PageHeader, Skeleton, buttonVariants, toast } from "@nb/ui";
import {
  isBackInStock,
  useAlertStore,
  useAlertsOf,
  watchedPrice,
  type ProductAlert,
} from "@/entities/alert";
import { useCurrentCustomer } from "@/entities/customer";
import {
  ProductImage,
  productPath,
  useCatalog,
  useColorLabel,
  variantLabel,
  type RetailProduct,
} from "@/entities/product";
import { unitPriceFor, usePromotions } from "@/entities/promotion";

function AlertItem({
  alert,
  product,
  now,
}: {
  alert: ProductAlert;
  product: RetailProduct | undefined;
  now: number;
}) {
  const { t, formatDate, formatMoney } = useI18n();
  const colorLabel = useColorLabel();
  const promotions = usePromotions();
  const name = product?.title ?? t("alerts.productGone");
  const variant = product?.variants.find((item) => item.id === alert.variantId) ?? null;
  const label = variantLabel(variant, colorLabel);
  const link = product
    ? alert.variantId
      ? `${productPath(product)}?variant=${encodeURIComponent(alert.variantId)}`
      : productPath(product)
    : null;
  const price = product ? unitPriceFor(product, promotions, now) : null;
  const triggered = Boolean(alert.triggeredAt);

  let watch: string;
  if (alert.type === "back_in_stock")
    watch =
      product && isBackInStock(product, alert.variantId)
        ? t("alerts.backNow")
        : t("alerts.stillSoldOut");
  else
    watch =
      alert.targetPrice !== null
        ? t("alerts.watchBelow", { price: formatMoney(watchedPrice(alert)) })
        : t("alerts.watchAnyDrop", { price: formatMoney(alert.priceAtCreation) });

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="w-16 shrink-0 sm:w-20">
          {product ? (
            <ProductImage product={product} />
          ) : (
            <Skeleton className="aspect-square rounded-xl" />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={alert.type === "back_in_stock" ? "info" : "accent"}>
              {t(`alerts.type.${alert.type}`)}
            </Badge>
            <Badge tone={triggered ? "success" : "neutral"} dot>
              {triggered ? t("alerts.status.triggered") : t("alerts.status.waiting")}
            </Badge>
          </div>
          {link ? (
            <Link to={link} className="truncate font-semibold text-fg hover:text-primary">
              {name}
            </Link>
          ) : (
            <span className="truncate font-semibold text-fg-muted">{name}</span>
          )}
          {label && <p className="text-xs text-fg-subtle">{label}</p>}
          <p className="text-sm text-fg-muted">
            {watch}
            {alert.type === "price_drop" && price !== null && (
              <span className="text-fg">
                {" "}
                · {t("alerts.priceNow", { price: formatMoney(price) })}
              </span>
            )}
          </p>
          <p className="text-xs text-fg-subtle">
            {triggered
              ? t("alerts.triggeredOn", { date: formatDate(alert.triggeredAt!, "medium") })
              : t("alerts.since", { date: formatDate(alert.createdAt, "medium") })}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
        {link && triggered && (
          <Link to={link} className={buttonVariants({ size: "sm" })}>
            {t("alerts.viewProduct")}
          </Link>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="text-danger"
          icon={<Trash2 aria-hidden="true" />}
          aria-label={t("alerts.removeNamed", { name })}
          onClick={() => {
            useAlertStore.getState().remove(alert.id);
            toast.info(t("alerts.removed"), { description: name });
          }}
        >
          {t("alerts.remove")}
        </Button>
      </div>
    </li>
  );
}

/** `/account/alerts`: the customer's back-in-stock and price-drop alerts. */
export default function AlertsPage() {
  const { t } = useI18n();
  const customer = useCurrentCustomer();
  const owner = { customerId: customer?.id ?? null, email: customer?.email ?? null };
  const alerts = useAlertsOf(owner);
  const { byId, isPending } = useCatalog();
  const [now] = useState(() => Date.now());
  const waiting = alerts.filter((alert) => !alert.triggeredAt).length;

  usePageMeta({ title: t("alerts.page.title"), noIndex: true });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("alerts.page.title")}
        description={t("alerts.page.description")}
        badge={
          waiting > 0 ? (
            <Badge tone="primary">{t("alerts.page.waiting", { count: waiting })}</Badge>
          ) : undefined
        }
        className="mb-0"
      />
      {alerts.length === 0 ? (
        <EmptyState
          icon={<BellRing />}
          title={t("alerts.page.emptyTitle")}
          description={t("alerts.page.emptyBody")}
          action={
            <Link to="/products" className={buttonVariants()}>
              {t("catalog.browseAll")}
            </Link>
          }
        />
      ) : isPending ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : (
        <ul className="flex flex-col gap-4">
          {alerts.map((alert) => (
            <AlertItem key={alert.id} alert={alert} product={byId.get(alert.productId)} now={now} />
          ))}
        </ul>
      )}
    </div>
  );
}
