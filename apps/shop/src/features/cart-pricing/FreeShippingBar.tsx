import { Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Progress } from "@nb/ui";
import type { CartPricing } from "./useCartPricing";

/** "You're $12.40 away from free delivery" with a progress bar (announced politely). */
export function FreeShippingBar({
  progress,
  className,
}: {
  progress: CartPricing["progress"];
  className?: string;
}) {
  const { t, formatMoney } = useI18n();
  if (!progress) return null;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p
        className={cn(
          "flex items-center gap-2 text-sm font-medium",
          progress.reached ? "text-success" : "text-fg"
        )}
        aria-live="polite"
      >
        <Truck className="size-4 shrink-0" aria-hidden="true" />
        {progress.reached
          ? t("cart.freeShipping.reached")
          : t("cart.freeShipping.progress", { amount: formatMoney(progress.remaining) })}
      </p>
      <Progress
        value={progress.percent}
        tone={progress.reached ? "success" : "primary"}
        label={t("cart.freeShipping.label")}
      />
    </div>
  );
}
