import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Card, CardBody, CardHeader, Money } from "@nb/ui";
import type { CartItem, CartTotals, ShippingMethod } from "@/entities/cart";
import { ProductImage } from "@/entities/product";

const PREVIEW_COUNT = 4;

function Row({
  label,
  children,
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", className)}>
      <dt className="text-fg-muted">{label}</dt>
      <dd className="text-end font-medium text-fg tabular-nums">{children}</dd>
    </div>
  );
}

/** Order summary shown next to every checkout step (totals follow the chosen shipping method). */
export function CheckoutSummary({
  items,
  totals,
  shippingMethod,
  taxExempt,
  approvalLimit,
}: {
  items: readonly CartItem[];
  totals: CartTotals;
  shippingMethod: ShippingMethod;
  taxExempt: boolean;
  approvalLimit: number | null;
}) {
  const { t, formatMoney } = useI18n();
  const preview = items.slice(0, PREVIEW_COUNT);
  const more = items.length - preview.length;

  return (
    <Card className="lg:sticky lg:top-40">
      <CardHeader
        title={t("checkout.summary.title")}
        description={t("cart.lineCount", { count: items.length })}
      />
      <CardBody className="flex flex-col gap-4">
        <ul className="flex flex-col gap-3">
          {preview.map((item) => (
            <li key={item.product.id} className="flex items-center gap-3">
              <span className="relative shrink-0">
                <ProductImage product={item.product} className="size-12" />
                <span
                  className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-fg px-1 text-[0.6875rem] font-semibold text-bg tabular-nums"
                  aria-hidden="true"
                >
                  {item.quantity}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm text-fg">{item.product.title}</span>
                <span className="sr-only">
                  {t("checkout.summary.quantity", { count: item.quantity })}
                </span>
              </span>
              <Money value={item.lineTotal} className="shrink-0 text-sm font-medium" />
            </li>
          ))}
        </ul>
        {more > 0 && (
          <p className="-mt-1 text-xs text-fg-subtle">
            {t("checkout.summary.more", { count: more })}
          </p>
        )}

        <dl className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm">
          <Row label={t("cart.subtotal")}>
            <Money value={totals.subtotal} />
          </Row>
          {totals.tierSavings > 0 && (
            <Row label={t("cart.tierSavings")} className="[&_dd]:text-success">
              <Money value={-totals.tierSavings} />
            </Row>
          )}
          <Row
            label={t("checkout.summary.shippingMethod", {
              method: t(`checkout.shippingMethod.${shippingMethod}`),
            })}
          >
            {totals.shipping === 0 ? t("common.free") : <Money value={totals.shipping} />}
          </Row>
          <Row label={t("cart.tax")}>
            {taxExempt ? (
              <span className="text-fg-muted">{t("cart.taxExempt")}</span>
            ) : (
              <Money value={totals.tax} />
            )}
          </Row>
          <Row
            label={<span className="font-semibold text-fg">{t("cart.total")}</span>}
            className="mt-1 border-t border-border pt-3.5"
          >
            <Money value={totals.total} className="text-xl font-semibold tracking-tight" />
          </Row>
        </dl>

        {approvalLimit !== null && (
          <Alert tone="warning" title={t("checkout.approval.title")}>
            {t("checkout.approval.body", { limit: formatMoney(approvalLimit) })}
          </Alert>
        )}

        <p className="flex items-center gap-2 text-xs text-fg-subtle">
          <Lock className="size-3.5 shrink-0" aria-hidden="true" />
          {t("cart.secureNote")}
        </p>
      </CardBody>
    </Card>
  );
}
