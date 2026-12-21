import { CalendarClock } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Card, CardBody, CardHeader, DescriptionList, Money, Progress } from "@nb/ui";
import { quoteTotals, type Quote, type QuoteStatus } from "@/entities/quote";
import type { Validity } from "../model/quotes";

/** Validity countdown: days left with a progress bar while the quote can be accepted. */
export function ValidityCountdown({
  quote,
  status,
  info,
}: {
  quote: Quote;
  status: QuoteStatus;
  info: Validity;
}) {
  const { t, formatDate } = useI18n();
  if (!info || !quote.validUntil) return null;
  const live = status === "quoted";
  const urgent = live && info.daysLeft <= 5;
  return (
    <Card>
      <CardBody className="flex h-full flex-col gap-3">
        <p className="flex items-center gap-2 text-sm font-medium text-fg-muted">
          <CalendarClock
            className={urgent ? "size-4 text-warning" : "size-4 text-primary"}
            aria-hidden="true"
          />
          {t("quotes.detail.validity")}
        </p>
        {info.expired ? (
          <p className="text-lg font-semibold text-fg">
            {t("quotes.detail.expiredOn", { date: formatDate(quote.validUntil, "long") })}
          </p>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline justify-between gap-2">
              <span
                className={cn(
                  "text-2xl font-semibold tracking-tight",
                  urgent ? "text-warning" : "text-fg"
                )}
              >
                {t("quotes.detail.daysLeft", { count: info.daysLeft })}
              </span>
              <span className="text-xs text-fg-subtle">
                {t("quotes.detail.validUntil", { date: formatDate(quote.validUntil, "long") })}
              </span>
            </p>
            {live && (
              <Progress
                value={info.remaining * 100}
                tone={urgent ? "warning" : "primary"}
                label={t("quotes.detail.validity")}
              />
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}

/** List vs quoted totals. */
export function QuoteTotals({ quote }: { quote: Quote }) {
  const { t } = useI18n();
  const totals = quoteTotals(quote);
  const priced = quote.lines.every((line) => line.quotedUnitPrice !== null);
  const saved = priced && totals.savings > 0;
  return (
    <Card>
      <CardBody>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="font-medium text-fg-muted">{t("quotes.detail.quotedTotal")}</dt>
            <dd className="text-2xl font-semibold tracking-tight text-fg">
              {priced ? <Money value={totals.quoted} /> : t("quotes.detail.pending")}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-fg-muted">{t("quotes.detail.listTotal")}</dt>
            <dd className={saved ? "text-fg-subtle line-through" : "font-medium text-fg"}>
              <Money value={totals.list} />
            </dd>
          </div>
          {saved && (
            <div className="flex justify-between gap-4">
              <dt className="text-fg-muted">{t("quotes.detail.savings")}</dt>
              <dd className="font-medium text-success">
                <Money value={-totals.savings} />
              </dd>
            </div>
          )}
        </dl>
      </CardBody>
    </Card>
  );
}

/** Who requested and priced the quote, and when. */
export function QuoteDetails({ quote, companyName }: { quote: Quote; companyName: string | null }) {
  const { t, formatDate, formatDateTime } = useI18n();
  return (
    <Card>
      <CardHeader title={t("common.details")} />
      <CardBody>
        <DescriptionList
          items={[
            { term: t("quotes.col.date"), details: formatDate(quote.createdAt, "long") },
            {
              term: t("quotes.col.buyer"),
              details: (
                <>
                  <span className="block">{quote.buyerName}</span>
                  <span className="block font-normal break-all text-fg-muted">
                    {quote.buyerEmail}
                  </span>
                </>
              ),
            },
            ...(companyName ? [{ term: t("quotes.col.company"), details: companyName }] : []),
            ...(quote.respondedAt && quote.respondedBy
              ? [
                  {
                    term: t("quotes.chat.seller"),
                    details: (
                      <>
                        <span className="block">{quote.respondedBy}</span>
                        <span className="block font-normal text-fg-muted">
                          {formatDateTime(quote.respondedAt)}
                        </span>
                      </>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </CardBody>
    </Card>
  );
}
