import { useId, useState } from "react";
import { Gift } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Textarea } from "@nb/ui";
import { useCartStore } from "@/entities/cart";

const GIFT_MESSAGE_MAX = 200;

/** Optional gift message printed on a card in the parcel (kept with the cart). */
export function GiftMessage() {
  const { t } = useI18n();
  const id = useId();
  const message = useCartStore((state) => state.giftMessage);
  const setMessage = useCartStore((state) => state.setGiftMessage);
  const [initiallyOpen] = useState(() => message.length > 0);
  return (
    <details
      className="group mt-6 rounded-2xl border border-border bg-surface shadow-card"
      open={initiallyOpen || undefined}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-medium text-fg [&::-webkit-details-marker]:hidden">
        <Gift className="size-5 text-primary" aria-hidden="true" />
        {t("cart.giftMessage.title")}
      </summary>
      <div className="flex flex-col gap-1.5 px-5 pb-5">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          {t("cart.giftMessage.label")}
        </label>
        <Textarea
          id={id}
          value={message}
          rows={3}
          maxLength={GIFT_MESSAGE_MAX}
          onChange={(event) => setMessage(event.target.value.slice(0, GIFT_MESSAGE_MAX))}
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="flex justify-between gap-4 text-xs text-fg-subtle">
          <span>{t("cart.giftMessage.hint", { count: GIFT_MESSAGE_MAX })}</span>
          <span className="tabular-nums" aria-hidden="true">
            {t("cart.giftMessage.count", { count: message.length, max: GIFT_MESSAGE_MAX })}
          </span>
        </p>
      </div>
    </details>
  );
}
