import { useState } from "react";
import { Send } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  Money,
  Textarea,
  toast,
  RemoteImg,
} from "@nb/ui";
import { QUOTE_VALIDITY_DAYS, respondToQuote, type Quote } from "@/entities/quote";
import type { User } from "@/entities/user";
import { parsePrice, parseResponsePrices, responseTotal } from "../model/quotes";

const MAX_VALID_DAYS = 90;

/** Store (super admin) response: a price per line, validity and a note to the buyer. */
export function QuoteRespondForm({ quote, user }: { quote: Quote; user: User }) {
  const { t, formatPercent, formatMoney } = useI18n();
  const [prices, setPrices] = useState<Record<number, string>>(() =>
    Object.fromEntries(quote.lines.map((line) => [line.productId, line.listUnitPrice.toFixed(2)]))
  );
  const [days, setDays] = useState(String(QUOTE_VALIDITY_DAYS));
  const [note, setNote] = useState("");
  const [invalid, setInvalid] = useState<number[]>([]);
  const [daysError, setDaysError] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const parsed = parseResponsePrices(quote, prices);
  const total = responseTotal(quote, parsed.prices);

  const submit = async () => {
    const validDays = Number(days);
    const daysOk = Number.isInteger(validDays) && validDays >= 1 && validDays <= MAX_VALID_DAYS;
    setInvalid(parsed.invalid);
    setDaysError(!daysOk);
    if (parsed.invalid.length || !daysOk) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('#quote-respond [aria-invalid="true"]')?.focus()
      );
      return;
    }
    setSending(true);
    setFailure(null);
    const result = await respondToQuote(user, quote.id, parsed.prices, note, validDays);
    setSending(false);
    if (!result.ok) {
      setFailure(t(result.error));
      return;
    }
    toast.success(t("quotes.respond.sent", { number: quote.number, name: quote.buyerName }));
  };

  return (
    <Card id="quote-respond">
      <CardHeader title={t("quotes.respond.title")} description={t("quotes.respond.description")} />
      <CardBody>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <ul className="divide-y divide-border rounded-xl border border-border">
            {quote.lines.map((line) => {
              const price = parsePrice(prices[line.productId] ?? "");
              const discount =
                price !== null && price < line.listUnitPrice ? 1 - price / line.listUnitPrice : 0;
              return (
                <li
                  key={line.productId}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <RemoteImg
                      src={line.thumbnail}
                      alt=""
                      className="size-10 shrink-0 rounded-lg bg-surface-2 object-contain"
                    />
                    <div className="min-w-0">
                      <p className="line-clamp-1 text-sm font-medium text-fg">{line.title}</p>
                      <p className="text-xs text-fg-subtle">
                        <span className="font-mono">{line.sku}</span> ·{" "}
                        {t("common.units", { count: line.quantity })} ·{" "}
                        {t("quotes.form.listPrice", { price: formatMoney(line.listUnitPrice) })}
                      </p>
                      {line.targetUnitPrice !== null && (
                        <p className="text-xs font-medium text-primary">
                          {t("quotes.respond.target", { price: formatMoney(line.targetUnitPrice) })}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-end gap-3">
                    {discount > 0 && (
                      <span className="pb-2.5 text-xs font-medium whitespace-nowrap text-success">
                        {t("quotes.respond.belowList", { percent: formatPercent(discount, 1) })}
                      </span>
                    )}
                    <Field
                      label={t("quotes.respond.price")}
                      error={
                        invalid.includes(line.productId) ? t("validation.positive") : undefined
                      }
                      className="w-40"
                    >
                      <Input
                        value={prices[line.productId] ?? ""}
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={t("quotes.respond.priceFor", { name: line.title })}
                        startAdornment={<span className="text-xs font-medium">$</span>}
                        onChange={(event) => {
                          setPrices((current) => ({
                            ...current,
                            [line.productId]: event.target.value.replace(/[^\d.,]/g, ""),
                          }));
                          setInvalid((current) => current.filter((id) => id !== line.productId));
                        }}
                      />
                    </Field>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <Field
              label={t("quotes.respond.validDays")}
              error={daysError ? t("validation.number") : undefined}
            >
              <Input
                type="number"
                min={1}
                max={MAX_VALID_DAYS}
                value={days}
                onChange={(event) => {
                  setDays(event.target.value);
                  setDaysError(false);
                }}
              />
            </Field>
            <Field label={t("quotes.respond.note")}>
              <Textarea
                value={note}
                rows={2}
                maxLength={1000}
                onChange={(event) => setNote(event.target.value)}
              />
            </Field>
          </div>

          {failure && <Alert tone="danger">{failure}</Alert>}

          <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-baseline gap-2 text-sm text-fg-muted">
              <span>{t("quotes.respond.total")}</span>
              <Money value={total} className="text-lg font-semibold text-fg" />
            </p>
            <Button type="submit" loading={sending} icon={<Send aria-hidden="true" />}>
              {t("quotes.respond.submit")}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
