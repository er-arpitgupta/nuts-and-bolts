import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { FileQuestion, ShieldAlert } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { EmptyState, PageHeader, buttonVariants } from "@nb/ui";
import { QuoteStatusBadge, canRespondToQuote, canViewQuote, useQuoteStore } from "@/entities/quote";
import { useCompanies, useCurrentUser } from "@/entities/user";
import { quoteState } from "./model/quotes";
import { QuoteBuyerActions } from "./ui/QuoteBuyerActions";
import { QuoteConversation } from "./ui/QuoteConversation";
import { QuoteLinesTable } from "./ui/QuoteLinesTable";
import { QuoteRespondForm } from "./ui/QuoteRespondForm";
import { QuoteDetails, QuoteTotals, ValidityCountdown } from "./ui/QuoteSummary";

export default function QuoteDetailPage() {
  const { t, formatDate } = useI18n();
  const { quoteId } = useParams();
  const user = useCurrentUser();
  const companies = useCompanies();
  const quote = useQuoteStore((state) => state.quotes.find((item) => item.id === quoteId) ?? null);
  const state = useMemo(() => (quote ? quoteState(quote) : null), [quote]);
  usePageMeta({ title: quote?.number ?? t("quotes.title"), noIndex: true });

  const backTo =
    user?.isSuperAdmin && quote?.userId !== user.id ? "/admin/quotes" : "/account/quotes";
  const back = { to: backTo, label: t("quotes.backToQuotes") };

  if (!quote || !state || !user) {
    return (
      <>
        <PageHeader title={t("quotes.detail.notFoundTitle")} back={back} />
        <EmptyState
          icon={<FileQuestion />}
          title={t("quotes.detail.notFoundTitle")}
          description={t("quotes.detail.notFoundBody")}
          action={
            <Link to={backTo} className={buttonVariants({ variant: "secondary" })}>
              {t("quotes.backToQuotes")}
            </Link>
          }
        />
      </>
    );
  }

  if (!canViewQuote(quote, user)) {
    return (
      <>
        <PageHeader title={t("errors.forbiddenTitle")} back={back} />
        <EmptyState
          icon={<ShieldAlert />}
          title={t("errors.forbiddenTitle")}
          description={t("errors.forbiddenBody")}
        />
      </>
    );
  }

  const { status, validity } = state;
  const owner = quote.userId === user.id;
  const companyName = companies.find((company) => company.id === quote.companyId)?.name ?? null;
  const open = status === "requested" || status === "quoted";

  return (
    <>
      <PageHeader
        title={quote.number}
        badge={<QuoteStatusBadge status={status} />}
        description={t("quotes.detail.requestedBy", {
          name: quote.buyerName,
          date: formatDate(quote.createdAt, "long"),
        })}
        back={back}
      />

      <div className="flex flex-col gap-6">
        {owner && <QuoteBuyerActions quote={quote} status={status} user={user} />}
        {canRespondToQuote(quote, user) && (
          <QuoteRespondForm key={quote.updatedAt} quote={quote} user={user} />
        )}
        <div
          className={validity ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : "grid grid-cols-1 gap-4"}
        >
          <QuoteTotals quote={quote} />
          <ValidityCountdown quote={quote} status={status} info={validity} />
        </div>
        <section aria-labelledby="quote-lines-title" className="flex flex-col gap-3">
          <h2 id="quote-lines-title" className="text-lg font-semibold text-fg">
            {t("quotes.detail.products")}
          </h2>
          <QuoteLinesTable
            lines={quote.lines}
            priced={quote.lines.every((line) => line.quotedUnitPrice !== null)}
          />
        </section>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <QuoteConversation quote={quote} user={user} open={open} />
          <QuoteDetails
            quote={quote}
            companyName={user.isSuperAdmin || !owner ? companyName : null}
          />
        </div>
      </div>
    </>
  );
}
