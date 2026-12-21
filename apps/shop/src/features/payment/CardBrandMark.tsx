import { CreditCard } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { CARD_BRAND_NAMES, type CardBrand } from "@/entities/payment-method";

const SHORT: Record<CardBrand, string> = {
  visa: "VISA",
  mastercard: "MC",
  amex: "AMEX",
  discover: "DISC",
  jcb: "JCB",
  diners: "DC",
  unionpay: "UP",
  unknown: "",
};

/** Compact card brand mark (text wordmark, theme colours). Decorative unless `labelled`. */
export function CardBrandMark({
  brand,
  className,
  labelled = false,
}: {
  brand: CardBrand;
  className?: string;
  labelled?: boolean;
}) {
  const label = labelled
    ? { role: "img", "aria-label": CARD_BRAND_NAMES[brand] }
    : { "aria-hidden": true };
  return (
    <span
      {...label}
      className={cn(
        "inline-grid h-6 min-w-10 shrink-0 place-items-center rounded-md border border-border bg-surface px-1.5 font-mono text-[0.625rem] font-bold tracking-wide text-fg",
        brand === "visa" && "text-info",
        brand === "mastercard" && "text-accent-soft-fg",
        brand === "amex" && "text-primary",
        className
      )}
    >
      {brand === "unknown" ? <CreditCard className="size-3.5 text-fg-subtle" /> : SHORT[brand]}
    </span>
  );
}
