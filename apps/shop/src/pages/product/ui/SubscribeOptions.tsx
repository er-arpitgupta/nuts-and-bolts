import { useId } from "react";
import { Repeat } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Select } from "@nb/ui";
import {
  SUBSCRIBE_DISCOUNT_PERCENT,
  SUBSCRIPTION_INTERVALS,
  type SubscriptionInterval,
} from "@/entities/cart";
import type { PurchaseForm } from "@/features/purchase/usePurchaseForm";

const round2 = (value: number) => Math.round(value * 100) / 100;

/** One-time purchase or subscribe & save (with the delivery interval) for subscribable products. */
export function SubscribeOptions({ form }: { form: PurchaseForm }) {
  const { t, formatMoney, formatPercent } = useI18n();
  const id = useId();
  const oneOff = form.live.price;
  const subscribed = round2(oneOff * (1 - SUBSCRIBE_DISCOUNT_PERCENT / 100));
  const active = form.subscription !== null;
  const option = (selected: boolean) =>
    cn(
      "flex cursor-pointer flex-col gap-2 rounded-xl border p-3.5 transition-colors",
      selected
        ? "border-primary bg-primary-soft/50 ring-1 ring-primary"
        : "border-border hover:border-border-strong"
    );

  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-sm font-medium text-fg">
        {t("product.subscribe.legend")}
      </legend>
      <label className={cn(option(!active), "flex-row items-center gap-3")}>
        <input
          type="radio"
          name={`${id}-plan`}
          checked={!active}
          onChange={() => form.setSubscription(null)}
          className="size-4 shrink-0"
        />
        <span className="flex-1 text-sm font-medium text-fg">{t("product.subscribe.oneOff")}</span>
        <span className="text-sm font-semibold text-fg tabular-nums">{formatMoney(oneOff)}</span>
      </label>
      <div className={option(active)}>
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="radio"
            name={`${id}-plan`}
            checked={active}
            onChange={() => form.setSubscription("1m")}
            className="size-4 shrink-0"
          />
          <span className="flex flex-1 items-center gap-1.5 text-sm font-medium text-fg">
            <Repeat className="size-4 text-primary" aria-hidden="true" />
            {t("product.subscribe.title", {
              percent: formatPercent(SUBSCRIBE_DISCOUNT_PERCENT / 100),
            })}
          </span>
          <span className="flex flex-col items-end text-sm tabular-nums">
            <span className="font-semibold text-success">{formatMoney(subscribed)}</span>
            <s className="text-xs text-fg-subtle">{formatMoney(oneOff)}</s>
          </span>
        </label>
        {active && (
          <div className="flex animate-fade-in flex-col gap-2 ps-7">
            <label htmlFor={`${id}-interval`} className="text-xs font-medium text-fg-muted">
              {t("product.subscribe.every")}
            </label>
            <Select<SubscriptionInterval>
              id={`${id}-interval`}
              selectSize="sm"
              value={form.subscription ?? "1m"}
              onValueChange={(interval) => form.setSubscription(interval)}
              className="max-w-56"
              options={SUBSCRIPTION_INTERVALS.map((interval) => ({
                value: interval,
                label: t(`product.subscribe.interval.${interval}`),
              }))}
            />
            <p className="text-xs text-success">
              {t("product.subscribe.saving", { amount: formatMoney(round2(oneOff - subscribed)) })}
            </p>
            <p className="text-xs text-fg-subtle">{t("product.subscribe.note")}</p>
          </div>
        )}
      </div>
    </fieldset>
  );
}
