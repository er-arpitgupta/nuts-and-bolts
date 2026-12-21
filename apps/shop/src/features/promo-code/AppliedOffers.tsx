import { BadgePercent, Gift, Truck, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { toast } from "@nb/ui";
import { cartActions } from "@/entities/cart";
import type { CartPricing } from "@/features/cart-pricing/useCartPricing";
import { useCodeProblemText, usePromotionText } from "./promotion-text";

const ICONS = { free_shipping: Truck, gift: Gift } as const;

/**
 * Codes and automatic offers on the order with what each takes off. Saved codes that stopped
 * qualifying (e.g. the subtotal dropped below the minimum) stay listed with the reason.
 */
export function AppliedOffers({
  pricing,
  className,
}: {
  pricing: Pick<CartPricing, "codes" | "priced">;
  className?: string;
}) {
  const { t, formatMoney } = useI18n();
  const describe = usePromotionText();
  const problemText = useCodeProblemText();
  const { applied, rejected } = pricing.priced.promotions;
  const stale = rejected.filter((entry) => pricing.codes.includes(entry.code));
  if (!applied.length && !stale.length) return null;

  const remove = (code: string) => {
    cartActions.removeCode(code);
    toast.info(t("cart.promo.removed", { code }));
  };

  return (
    <ul aria-label={t("cart.offer.list")} className={cn("flex flex-col gap-2", className)}>
      {applied.map(({ promotion, amount }) => {
        const Icon = ICONS[promotion.kind as keyof typeof ICONS] ?? BadgePercent;
        return (
          <li
            key={promotion.id}
            className="flex animate-fade-in items-start gap-2.5 rounded-xl bg-success-soft/60 px-3 py-2 text-sm"
          >
            <Icon className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-fg">
                {promotion.code ?? t("cart.offer.automatic")}
              </span>
              <span className="block text-xs text-fg-muted">
                {describe(promotion)}
                {promotion.affiliate && (
                  <> · {t("cart.offer.partner", { partner: promotion.affiliate })}</>
                )}
              </span>
            </span>
            {amount > 0 && (
              <span className="font-medium text-success tabular-nums">−{formatMoney(amount)}</span>
            )}
            {promotion.code && (
              <button
                type="button"
                onClick={() => remove(promotion.code!)}
                aria-label={t("cart.promo.remove", { code: promotion.code })}
                className="-me-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-fg-subtle hover:bg-surface hover:text-fg"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </li>
        );
      })}
      {stale.map((entry) => (
        <li
          key={entry.code}
          className="flex animate-fade-in items-start gap-2.5 rounded-xl border border-dashed border-warning/40 px-3 py-2 text-sm"
        >
          <BadgePercent className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-fg">
              {entry.code} · {t("cart.promo.notApplied")}
            </span>
            <span className="block text-xs text-fg-muted">{problemText(entry)}</span>
          </span>
          <button
            type="button"
            onClick={() => remove(entry.code)}
            aria-label={t("cart.promo.remove", { code: entry.code })}
            className="-me-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-fg-subtle hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
