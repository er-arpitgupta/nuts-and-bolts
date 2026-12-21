import type { ReactNode } from "react";
import { Link } from "react-router";
import { Gift, Repeat, Sparkles } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { slugify } from "@nb/platform/lib/slug";
import { Badge } from "@nb/ui";
import type { OrderLine } from "@/entities/order";
import { ProductImage, productPath, useColorLabel } from "@/entities/product";
import type { SubscriptionInterval } from "@/entities/cart";
import { variantText } from "./order-view";

/** The products of an order with variant, quantity, price and badges; `actions` per line. */
export function OrderLinesList({
  lines,
  actions,
  returned,
  className,
  compact = false,
}: {
  lines: readonly OrderLine[];
  actions?: (line: OrderLine) => ReactNode;
  /** Returned units per line ("1 returned"). */
  returned?: (line: OrderLine) => number;
  className?: string;
  compact?: boolean;
}) {
  const { t, formatMoney, formatDate } = useI18n();
  const colorLabel = useColorLabel();
  return (
    <ul className={cn("flex flex-col divide-y divide-border", className)}>
      {lines.map((line, index) => {
        const variant = variantText(line, colorLabel);
        const returnedCount = returned?.(line) ?? 0;
        const path = productPath({ id: line.productId, slug: slugify(line.title) });
        return (
          <li
            key={`${line.productId}-${line.variantId}-${line.gift}-${index}`}
            className={cn("flex gap-3", compact ? "py-3" : "py-4")}
          >
            <Link
              to={path}
              className={cn("shrink-0", compact ? "w-14" : "w-16 sm:w-20")}
              tabIndex={-1}
              aria-hidden="true"
            >
              <ProductImage
                product={{ id: line.productId, title: line.title, thumbnail: line.thumbnail }}
              />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div className="min-w-0">
                  <Link
                    to={path}
                    className="line-clamp-2 text-sm font-medium text-fg hover:text-primary hover:underline"
                  >
                    {line.title}
                  </Link>
                  {variant && <p className="text-xs text-fg-subtle">{variant}</p>}
                </div>
                <p className="text-sm font-semibold text-fg tabular-nums">
                  {line.gift
                    ? t("cart.line.freePrice")
                    : formatMoney(line.unitPrice * line.quantity)}
                </p>
              </div>
              <p className="text-xs text-fg-muted tabular-nums">
                {t("orders.line.qty", { count: line.quantity })}
                {!line.gift && line.quantity > 1 && (
                  <> · {t("cart.line.each", { price: formatMoney(line.unitPrice) })}</>
                )}
              </p>
              {(line.gift ||
                line.giftWrap ||
                line.subscription ||
                line.preorderDate ||
                returnedCount > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {line.gift && (
                    <Badge tone="accent">
                      <Gift aria-hidden="true" />
                      {t("orders.line.gift")}
                    </Badge>
                  )}
                  {line.giftWrap && (
                    <Badge tone="primary">
                      <Sparkles aria-hidden="true" />
                      {t("orders.line.giftWrap")}
                    </Badge>
                  )}
                  {line.subscription && (
                    <Badge tone="info">
                      <Repeat aria-hidden="true" />
                      {t(`cart.subscription.${line.subscription as SubscriptionInterval}`)}
                    </Badge>
                  )}
                  {line.preorderDate && (
                    <Badge tone="warning">
                      {t("cart.line.preorder", { date: formatDate(line.preorderDate) })}
                    </Badge>
                  )}
                  {returnedCount > 0 && (
                    <Badge tone="neutral">
                      {t("orders.line.returned", { count: returnedCount })}
                    </Badge>
                  )}
                </div>
              )}
              {actions && <div className="mt-1 flex flex-wrap gap-2">{actions(line)}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
