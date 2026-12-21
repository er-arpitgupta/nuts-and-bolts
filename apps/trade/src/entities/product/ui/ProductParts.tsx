import { Link, useLocation } from "react-router";
import { Lock } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Money } from "@nb/ui";
import { useCurrentUser } from "@/entities/user/model/hooks";
import { tierFor } from "../model/pricing";
import type { Product } from "../model/types";

/**
 * Unit price for a quantity (the volume-tier price). B2B prices are account-specific, so guests
 * see a "Sign in for price" link instead.
 */
export function ProductPrice({
  product,
  quantity,
  size = "md",
  className,
}: {
  product: Product;
  quantity?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const { pathname, search } = useLocation();
  if (!user) {
    return (
      <Link
        to={`/login?redirect=${encodeURIComponent(pathname + search)}`}
        className={cn(
          "inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline",
          className
        )}
      >
        <Lock className="size-3.5" aria-hidden="true" />
        {t("catalog.pricesHidden")}
      </Link>
    );
  }
  const tier = tierFor(product, quantity ?? product.moq);
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span
        className={cn(
          "font-semibold tracking-tight text-fg",
          size === "sm" && "text-base",
          size === "md" && "text-lg",
          size === "lg" && "text-3xl"
        )}
      >
        <Money value={tier.unitPrice} />
      </span>
      <span className="text-xs text-fg-subtle">{t("product.perUnit")}</span>
    </div>
  );
}

/** Volume price table; the row for `quantity` is highlighted. */
export function TierTable({
  product,
  quantity,
  className,
}: {
  product: Product;
  quantity?: number;
  className?: string;
}) {
  const { t, formatPercent } = useI18n();
  const active = tierFor(product, quantity ?? 0);
  return (
    <table className={cn("w-full text-sm", className)}>
      <caption className="sr-only">{t("product.volumePricing")}</caption>
      <thead>
        <tr className="text-xs text-fg-subtle">
          <th scope="col" className="pb-2 text-start font-medium">
            {t("common.quantity")}
          </th>
          <th scope="col" className="pb-2 text-end font-medium">
            {t("common.unitPrice")}
          </th>
          <th scope="col" className="pb-2 text-end font-medium">
            <span className="sr-only">{t("product.tierSave", { percent: "" })}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {product.tiers.map((tier, index) => {
          const next = product.tiers[index + 1];
          const current = quantity !== undefined && tier === active;
          return (
            <tr
              key={tier.minQty}
              className={cn(
                "border-t border-border transition-colors",
                current && "bg-primary-soft/60"
              )}
              aria-current={current || undefined}
            >
              <td className="py-2 ps-2">
                {next
                  ? t("product.tierRangeBetween", { min: tier.minQty, max: next.minQty - 1 })
                  : t("product.tierRange", { min: tier.minQty })}
              </td>
              <td className="py-2 text-end font-medium tabular-nums">
                <Money value={tier.unitPrice} />
              </td>
              <td className="py-2 pe-2 text-end">
                {tier.discountPercent > 0 && (
                  <Badge tone="success">
                    {t("product.tierSave", { percent: formatPercent(tier.discountPercent / 100) })}
                  </Badge>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
