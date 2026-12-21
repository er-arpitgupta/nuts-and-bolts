import { Clock, MapPin, Store, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { countryName } from "@nb/commerce/account";
import { AddressBlock } from "@nb/commerce/account/ui";
import { findBranch, formatBranchAddress, formatHours } from "@nb/commerce/location";
import { parseDay } from "@/entities/cart";
import type { Order } from "@/entities/order";

/** Delivery method with its date (or time slot) and address, or the pick-up branch. */
export function FulfilmentSummary({ order }: { order: Order }) {
  const { t, formatDate, locale } = useI18n();
  const { fulfilment } = order;
  const branch = findBranch(fulfilment.storeId);
  const pickup = fulfilment.method === "click_collect";
  const when = fulfilment.slot
    ? t("orders.detail.slot", {
        date: formatDate(parseDay(fulfilment.slot.date), "long"),
        window: formatHours(fulfilment.slot.window, locale) ?? fulfilment.slot.window,
      })
    : fulfilment.estimatedDelivery
      ? formatDate(fulfilment.estimatedDelivery, "long")
      : null;

  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="flex items-center gap-2 font-medium text-fg">
        {pickup ? (
          <Store className="size-4 text-fg-subtle" aria-hidden="true" />
        ) : (
          <Truck className="size-4 text-fg-subtle" aria-hidden="true" />
        )}
        {t(`orders.fulfilment.${fulfilment.method}`)}
      </p>
      {when && (
        <p className="flex items-start gap-2 text-fg-muted">
          <Clock className="mt-0.5 size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
          <span>
            <span className="block text-xs text-fg-subtle">
              {pickup ? t("orders.step.ready_for_pickup") : t("orders.detail.estimated")}
            </span>
            <span className="text-fg">{when}</span>
          </span>
        </p>
      )}
      {pickup && branch ? (
        <p className="flex items-start gap-2 text-fg-muted">
          <MapPin className="mt-0.5 size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
          <span>
            <span className="block font-medium text-fg">{branch.name}</span>
            {formatBranchAddress(branch)}
            <span className="mt-1 block text-xs text-fg-subtle">
              {t("orders.detail.pickupHint")}
            </span>
          </span>
        </p>
      ) : (
        order.shippingAddress && (
          <div className="flex items-start gap-2">
            <MapPin className="mt-1 size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
            <AddressBlock
              address={{
                ...order.shippingAddress,
                country: countryName(order.shippingAddress.country, locale),
              }}
            />
          </div>
        )
      )}
    </div>
  );
}
