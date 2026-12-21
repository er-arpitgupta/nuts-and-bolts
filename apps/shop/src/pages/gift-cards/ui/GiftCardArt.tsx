import { Cake, Gift, Heart, PartyPopper, Snowflake } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import type { GiftCardDesign } from "@/entities/gift-card";

const DESIGN: Record<GiftCardDesign, { className: string; icon: typeof Gift }> = {
  celebrate: { className: "bg-primary text-primary-fg", icon: PartyPopper },
  birthday: { className: "bg-accent-soft text-accent-soft-fg", icon: Cake },
  thanks: { className: "bg-success-soft text-success", icon: Heart },
  holiday: { className: "bg-danger-soft text-danger", icon: Snowflake },
  classic: { className: "bg-fg text-bg", icon: Gift },
};

/** The e-gift card artwork (theme colours), used for the picker and the live preview. */
export function GiftCardArt({
  design,
  amount,
  to,
  from,
  compact = false,
  className,
}: {
  design: GiftCardDesign;
  amount: number | null;
  to?: string;
  from?: string;
  compact?: boolean;
  className?: string;
}) {
  const { t, formatMoney } = useI18n();
  const { className: tone, icon: Icon } = DESIGN[design];
  return (
    <div
      role={compact ? undefined : "img"}
      aria-label={
        compact
          ? undefined
          : t("giftcards.card.label", {
              design: t(`giftcards.design.${design}`),
              amount: amount ? formatMoney(amount, { currency: "USD" }) : "",
            })
      }
      className={cn(
        "relative flex aspect-[8/5] flex-col justify-between overflow-hidden rounded-2xl p-4 shadow-raised",
        tone,
        compact && "rounded-xl p-2.5 shadow-card",
        className
      )}
    >
      <Icon
        className={cn("absolute -end-4 -bottom-4 opacity-20", compact ? "size-14" : "size-32")}
        aria-hidden="true"
      />
      <span className={cn("font-bold tracking-tight", compact ? "text-[0.625rem]" : "text-sm")}>
        {t("brand.name")}
      </span>
      {!compact && (
        <span className="relative flex flex-col gap-1">
          <span className="text-3xl font-semibold tabular-nums">
            {amount ? formatMoney(amount, { currency: "USD" }) : "—"}
          </span>
          {to && <span className="text-sm opacity-90">{t("giftcards.card.to", { name: to })}</span>}
          {from && (
            <span className="text-xs opacity-80">{t("giftcards.card.from", { name: from })}</span>
          )}
        </span>
      )}
    </div>
  );
}
