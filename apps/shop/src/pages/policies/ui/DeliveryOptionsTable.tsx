import { useI18n } from "@nb/platform/i18n";
import { DELIVERY_PRICES } from "@/entities/content";
import type { PolicyValues } from "@/entities/content";

/** Delivery options, prices and times (the shipping policy's table). */
export function DeliveryOptionsTable({ values }: { values: PolicyValues }) {
  const { t, formatMoney } = useI18n();
  const rows = [
    {
      method: t("policies.delivery.standard"),
      price: t("policies.delivery.standardPrice", {
        threshold: values.threshold,
        standard: values.standard,
      }),
      time: t("policies.delivery.standardTime"),
    },
    {
      method: t("policies.delivery.express"),
      price: formatMoney(DELIVERY_PRICES.express),
      time: t("policies.delivery.expressTime"),
    },
    {
      method: t("policies.delivery.nextDay"),
      price: t("policies.delivery.nextDayPrice"),
      time: t("policies.delivery.nextDayTime"),
    },
    {
      method: t("policies.delivery.collect"),
      price: t("common.free"),
      time: t("policies.delivery.collectTime"),
    },
  ];
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[32rem] border-collapse text-sm">
        <caption className="sr-only">{t("policies.delivery.caption")}</caption>
        <thead className="bg-surface-2 text-start text-xs font-medium tracking-wide text-fg-muted uppercase">
          <tr>
            <th scope="col" className="px-4 py-2.5 text-start">
              {t("policies.delivery.method")}
            </th>
            <th scope="col" className="px-4 py-2.5 text-start">
              {t("policies.delivery.price")}
            </th>
            <th scope="col" className="px-4 py-2.5 text-start">
              {t("policies.delivery.time")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.method}>
              <th scope="row" className="px-4 py-3 text-start font-medium text-fg">
                {row.method}
              </th>
              <td className="px-4 py-3 text-fg-muted tabular-nums">{row.price}</td>
              <td className="px-4 py-3 text-fg-muted">{row.time}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
