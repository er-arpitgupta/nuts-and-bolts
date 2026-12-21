import { useId, useRef, useState, type FormEvent } from "react";
import { Tag } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Button, Input, toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import { cartActions, promotionItems } from "@/entities/cart";
import { evaluatePromotions, normalizeCode, usePromotions } from "@/entities/promotion";
import type { CartPricing } from "@/features/cart-pricing/useCartPricing";
import { useCodeProblemText } from "./promotion-text";

/**
 * Promo code entry. A code is checked against the cart before it is saved, so the customer gets
 * the reason right away ("Spend $150 or more to use SAVE20.") instead of a silent failure.
 */
export function PromoCodeForm({
  pricing,
  className,
}: {
  pricing: Pick<CartPricing, "codes" | "priced" | "now" | "isFirstOrder">;
  className?: string;
}) {
  const { t } = useI18n();
  const id = useId();
  const promotions = usePromotions();
  const problemText = useCodeProblemText();
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const fail = (message: string) => {
    setError(message);
    setStatus("");
    inputRef.current?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeCode(code);
    if (!normalized) return fail(t("cart.promo.required"));
    if (pricing.codes.includes(normalized))
      return fail(problemText({ code: normalized, problem: "duplicate" }));
    const result = evaluatePromotions({
      items: promotionItems(pricing.priced.available),
      codes: [...pricing.codes, normalized],
      promotions,
      now: pricing.now,
      isFirstOrder: pricing.isFirstOrder,
    });
    const rejected = result.rejected.find((entry) => entry.code === normalized);
    if (rejected) return fail(problemText(rejected));
    const promotion = promotions.find((candidate) => candidate.code === normalized);
    cartActions.applyCode(normalized);
    track("select_promotion", {
      promotion_id: promotion?.id ?? normalized,
      coupon: normalized,
    });
    setCode("");
    setError(null);
    const message = t("cart.promo.applied", { code: normalized });
    setStatus(message);
    toast.success(message);
  };

  const errorId = `${id}-error`;
  return (
    <form noValidate onSubmit={submit} className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="flex items-center gap-1.5 text-sm font-medium text-fg">
        <Tag className="size-4 text-fg-subtle" aria-hidden="true" />
        {t("cart.promo.label")}
      </label>
      <div className="flex gap-2">
        <Input
          ref={inputRef}
          id={id}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            if (error) setError(null);
          }}
          placeholder={t("cart.promo.placeholder")}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="flex-1 uppercase placeholder:normal-case"
          maxLength={32}
        />
        <Button type="submit" variant="secondary">
          {t("cart.promo.apply")}
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="animate-fade-in text-xs font-medium text-danger">
          {error}
        </p>
      )}
      <p className="sr-only" role="status">
        {status}
      </p>
    </form>
  );
}
