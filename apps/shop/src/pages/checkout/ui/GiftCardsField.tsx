import { useId, useState, type FormEvent } from "react";
import { Gift, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Input, toast } from "@nb/ui";
import { useCartStore, type TotalsBreakdown } from "@/entities/cart";
import {
  findGiftCard,
  giftCardProblem,
  isGiftCardCode,
  maskGiftCardCode,
  normalizeGiftCardCode,
  useGiftCardStore,
} from "@/entities/gift-card";

/** Gift card codes on the order, with their live balance and what this order uses. */
export function GiftCardsField({
  tenders,
  now,
}: {
  tenders: TotalsBreakdown["giftCards"];
  now: number;
}) {
  const { t, formatMoney } = useI18n();
  const id = useId();
  const codes = useCartStore((state) => state.giftCards);
  const setCodes = useCartStore((state) => state.setGiftCards);
  const cards = useGiftCardStore((state) => state.cards);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeGiftCardCode(code);
    const problem = !isGiftCardCode(normalized)
      ? "format"
      : codes.includes(normalized)
        ? "duplicate"
        : giftCardProblem(findGiftCard(normalized), now);
    if (problem) {
      setError(t(`giftcards.problem.${problem}`));
      document.getElementById(id)?.focus();
      return;
    }
    setCodes([...codes, normalized]);
    setCode("");
    setError(null);
    toast.success(t("payments.giftCard.added"), { description: maskGiftCardCode(normalized) });
  };

  return (
    <div className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
        <Gift className="size-4 text-primary" aria-hidden="true" />
        {t("payments.giftCard.title")}
      </h3>
      {codes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {codes.map((saved) => {
            const card = cards.find((candidate) => candidate.code === saved) ?? null;
            const tender = tenders.find((candidate) => candidate.code === saved);
            const problem = giftCardProblem(card, now);
            return (
              <li
                key={saved}
                className="flex animate-fade-in items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-3 py-2.5 text-sm"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-mono font-medium text-fg">
                    {maskGiftCardCode(saved)}
                  </span>
                  <span className="block text-xs text-fg-muted">
                    {problem
                      ? t(`giftcards.problem.${problem}`)
                      : [
                          t("payments.giftCard.balance", { amount: formatMoney(card!.balance) }),
                          tender && tender.amount > 0
                            ? t("payments.giftCard.remaining", {
                                amount: formatMoney(tender.remaining),
                              })
                            : t("payments.giftCard.unused"),
                        ].join(" · ")}
                  </span>
                </span>
                {tender && tender.amount > 0 && (
                  <span className="font-medium text-success tabular-nums">
                    {t("payments.giftCard.using", { amount: formatMoney(tender.amount) })}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setCodes(codes.filter((candidate) => candidate !== saved))}
                  aria-label={t("payments.giftCard.remove", { code: maskGiftCardCode(saved) })}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <form noValidate onSubmit={submit} className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          {t("payments.giftCard.code")}
        </label>
        <div className="flex gap-2">
          <Input
            id={id}
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              setError(null);
            }}
            autoComplete="off"
            spellCheck={false}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            maxLength={24}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
            className="flex-1 font-mono uppercase"
          />
          <Button type="submit" variant="secondary">
            {t("payments.giftCard.apply")}
          </Button>
        </div>
        <p id={`${id}-hint`} className="text-xs text-fg-subtle">
          {t("payments.giftCard.codeHint")}
        </p>
        {error && (
          <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
