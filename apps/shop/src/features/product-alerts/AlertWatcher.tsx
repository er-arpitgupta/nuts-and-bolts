import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { toast } from "@nb/ui";
import { dueAlerts, useAlertStore } from "@/entities/alert";
import { useCurrentCustomer } from "@/entities/customer";
import { notify } from "@/entities/notification";
import { productPath, useCatalog } from "@/entities/product";
import { unitPriceFor, usePromotions } from "@/entities/promotion";

/**
 * Checks waiting back-in-stock and price-drop alerts whenever the catalogue or prices change:
 * alerts whose condition is met are marked triggered, their customers get a notification, and the
 * shopper on this device sees a toast for their own alerts. Renders nothing.
 */
export function AlertWatcher() {
  const { t, formatMoney } = useI18n();
  const navigate = useNavigate();
  const { byId, status } = useCatalog();
  const promotions = usePromotions();
  const alerts = useAlertStore((state) => state.alerts);
  const customerId = useCurrentCustomer()?.id ?? null;

  useEffect(() => {
    if (status !== "success" || !alerts.some((alert) => !alert.triggeredAt)) return;
    const now = Date.now();
    const due = dueAlerts(alerts, byId, (product) => unitPriceFor(product, promotions, now));
    if (!due.length) return;
    useAlertStore.getState().markTriggered(
      due.map(({ alert }) => alert.id),
      new Date(now).toISOString()
    );
    for (const { alert, product, price } of due) {
      const link = alert.variantId
        ? `${productPath(product)}?variant=${encodeURIComponent(alert.variantId)}`
        : productPath(product);
      const backInStock = alert.type === "back_in_stock";
      if (backInStock) notify([alert.customerId], "back_in_stock", { name: product.title }, link);
      else
        notify(
          [alert.customerId],
          "price_drop",
          {
            name: product.title,
            price: formatMoney(price),
            previous: formatMoney(alert.priceAtCreation),
          },
          link
        );
      // Guests' alerts were left on this device; customers only see their own.
      if (alert.customerId === null || alert.customerId === customerId)
        toast.success(
          backInStock
            ? t("alerts.toast.backInStock", { name: product.title })
            : t("alerts.toast.priceDrop", { name: product.title, price: formatMoney(price) }),
          { action: { label: t("alerts.toast.view"), onClick: () => void navigate(link) } }
        );
    }
  }, [status, alerts, byId, promotions, customerId, t, formatMoney, navigate]);

  return null;
}
