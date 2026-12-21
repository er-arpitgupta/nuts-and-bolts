import { useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Search } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { simulateLatency } from "@nb/platform/lib/async";
import { Badge, Button, Card, Field, Input, buttonVariants } from "@nb/ui";
import {
  findGiftCard,
  giftCardProblem,
  isGiftCardCode,
  normalizeGiftCardCode,
  useGiftCardStore,
  type GiftCardProblem,
} from "@/entities/gift-card";

/** Balance, validity and activity of a gift card code. */
export function CheckBalance({ now }: { now: number }) {
  const { t, formatMoney, formatDate } = useI18n();
  const id = useId();
  const [code, setCode] = useState("");
  const [checked, setChecked] = useState<string | null>(null);
  const [problem, setProblem] = useState<GiftCardProblem | null>(null);
  const [busy, setBusy] = useState(false);
  const card = useGiftCardStore(
    (state) => state.cards.find((candidate) => candidate.code === checked) ?? null
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeGiftCardCode(code);
    setChecked(null);
    if (!isGiftCardCode(normalized)) {
      setProblem("format");
      document.getElementById(id)?.focus();
      return;
    }
    setBusy(true);
    await simulateLatency(400);
    setBusy(false);
    const found = findGiftCard(normalized);
    const issue = giftCardProblem(found, now);
    setProblem(issue === "empty" || issue === "expired" ? null : issue);
    if (found) setChecked(found.code);
  };

  const expired = card ? Date.parse(card.expiresAt) <= now : false;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-fg">{t("giftcards.balance.title")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("giftcards.balance.description")}</p>
        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          className="mt-4 flex flex-col gap-4"
        >
          <Field
            id={id}
            label={t("giftcards.balance.code")}
            error={problem ? t(`giftcards.problem.${problem}`) : undefined}
            required
          >
            <Input
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                setProblem(null);
              }}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              autoComplete="off"
              spellCheck={false}
              maxLength={24}
              className="font-mono uppercase"
            />
          </Field>
          <Button
            type="submit"
            loading={busy}
            icon={<Search aria-hidden="true" />}
            className="self-start"
          >
            {busy ? t("giftcards.balance.checking") : t("giftcards.balance.submit")}
          </Button>
        </form>
      </Card>
      <div aria-live="polite">
        {card && (
          <Card className="flex animate-fade-up flex-col gap-4 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-sm text-fg-muted">{card.code}</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-fg tabular-nums">
                  {t("giftcards.balance.result", {
                    amount: formatMoney(card.balance, { currency: "USD" }),
                  })}
                </p>
                <p className="text-sm text-fg-muted">
                  {t("giftcards.balance.of", {
                    amount: formatMoney(card.initialBalance, { currency: "USD" }),
                  })}
                </p>
              </div>
              <Badge tone={expired ? "danger" : card.balance > 0 ? "success" : "neutral"}>
                {expired
                  ? t("giftcards.balance.expiredOn", { date: formatDate(card.expiresAt) })
                  : t("giftcards.balance.validUntil", { date: formatDate(card.expiresAt) })}
              </Badge>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-fg">{t("giftcards.balance.history")}</h3>
              <ul className="mt-2 flex flex-col gap-2 text-sm">
                {[...card.ledger].reverse().map((entry, index) => (
                  <li
                    key={`${entry.at}-${index}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-fg-muted">
                      {t(`giftcards.entry.${entry.kind}`, { number: entry.orderNumber ?? "" })}
                      <span className="block text-xs text-fg-subtle">{formatDate(entry.at)}</span>
                    </span>
                    <span className="font-medium text-fg tabular-nums">
                      {entry.kind === "redeem" ? "−" : "+"}
                      {formatMoney(entry.amount, { currency: "USD" })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {!expired && card.balance > 0 && (
              <Link
                to="/products"
                className={buttonVariants({ variant: "secondary", className: "self-start" })}
              >
                {t("giftcards.balance.use")}
              </Link>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
