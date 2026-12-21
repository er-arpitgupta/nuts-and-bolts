import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, FileText, ListPlus, ShieldCheck, Truck } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Button, Card, CardBody, CardHeader, Money, Progress, buttonVariants } from "@nb/ui";
import { FREE_SHIPPING_THRESHOLD, type CartTotals } from "@/entities/cart";
import { missingForFreeShipping } from "../model/cart-page";

function SummaryRow({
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

/** Totals, free-shipping progress, approval notice and the cart's next actions. */
export function CartSummary({
  totals,
  taxExempt,
  approvalLimit,
  onSaveAsList,
}: {
  totals: CartTotals;
  taxExempt: boolean;
  /** Spending limit when this order needs approval, otherwise null. */
  approvalLimit: number | null;
  onSaveAsList: () => void;
}) {
  const { t, formatMoney } = useI18n();
  const missing = missingForFreeShipping(FREE_SHIPPING_THRESHOLD, totals.subtotal);

  return (
    <Card className="lg:sticky lg:top-40">
      <CardHeader title={t("cart.summary")} />
      <CardBody className="flex flex-col gap-5">
        <div className="rounded-xl bg-surface-2/70 p-3">
          <p
            className="mb-2 flex items-center gap-2 text-xs font-medium text-fg-muted"
            aria-live="polite"
          >
            <Truck className="size-4 shrink-0" aria-hidden="true" />
            {missing > 0
              ? t("cart.freeShippingProgress", { amount: formatMoney(missing) })
              : t("cart.freeShippingReached")}
          </p>
          <Progress
            value={FREE_SHIPPING_THRESHOLD - missing}
            max={FREE_SHIPPING_THRESHOLD}
            tone={missing > 0 ? "primary" : "success"}
            label={t("cart.shippingStandard")}
          />
        </div>

        <dl className="flex flex-col gap-2.5 text-sm">
          <SummaryRow label={t("cart.subtotal")}>
            <Money value={totals.subtotal} />
          </SummaryRow>
          {totals.tierSavings > 0 && (
            <SummaryRow label={t("cart.tierSavings")} className="[&_dd]:text-success">
              <Money value={-totals.tierSavings} />
            </SummaryRow>
          )}
          <SummaryRow label={t("cart.shippingStandard")}>
            {totals.shipping === 0 ? t("common.free") : <Money value={totals.shipping} />}
          </SummaryRow>
          <SummaryRow label={t("cart.tax")}>
            {taxExempt ? (
              <span className="text-fg-muted">{t("cart.taxExempt")}</span>
            ) : (
              <Money value={totals.tax} />
            )}
          </SummaryRow>
          <SummaryRow
            label={<span className="font-semibold text-fg">{t("cart.estimatedTotal")}</span>}
            className="mt-1 border-t border-border pt-3.5"
          >
            <Money value={totals.total} className="text-xl font-semibold tracking-tight" />
          </SummaryRow>
        </dl>
        <p className="-mt-2 text-xs text-fg-subtle">{t("cart.shippingNote")}</p>

        {approvalLimit !== null && (
          <Alert tone="warning" title={t("cart.approvalTitle")}>
            {t("cart.approvalBody", { limit: formatMoney(approvalLimit) })}
          </Alert>
        )}

        <div className="flex flex-col gap-2">
          <Link to="/checkout" className={buttonVariants({ size: "lg", className: "w-full" })}>
            {t("cart.checkout")}
            <ArrowRight className="flip-rtl" aria-hidden="true" />
          </Link>
          <Button
            variant="secondary"
            icon={<ListPlus aria-hidden="true" />}
            onClick={onSaveAsList}
            className="w-full"
          >
            {t("cart.saveAsList")}
          </Button>
          <Link
            to="/account/quotes/new?from=cart"
            className={buttonVariants({ variant: "secondary", className: "w-full" })}
          >
            <FileText aria-hidden="true" />
            {t("cart.requestQuote")}
          </Link>
          <p className="text-center text-xs text-fg-subtle">{t("cart.quoteHint")}</p>
        </div>

        <p className="flex items-start gap-2 border-t border-border pt-4 text-xs text-fg-subtle">
          <ShieldCheck className="mt-px size-4 shrink-0 text-success" aria-hidden="true" />
          {t("cart.secureNote")}
        </p>
      </CardBody>
    </Card>
  );
}
