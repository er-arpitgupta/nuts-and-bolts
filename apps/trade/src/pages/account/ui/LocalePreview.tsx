import { Eye } from "lucide-react";
import { getLanguage, useI18n } from "@nb/platform/i18n";
import { Card, CardBody, CardHeader, DescriptionList } from "@nb/ui";

const SAMPLE_DATE = new Date();
const SAMPLE_AMOUNT = 1249.5;
const SAMPLE_NUMBER = 1234567.89;

/** Live sample of money, date and number formatting for the chosen language and currency. */
export function LocalePreview() {
  const { t, language, currency, formatMoney, formatDate, formatNumber, formatPercent, dir } =
    useI18n();
  const languageName = getLanguage(language).name;
  return (
    <Card aria-live="polite">
      <CardHeader
        title={t("account.preferences.previewTitle")}
        description={t("account.preferences.previewDescription")}
      />
      <CardBody className="flex flex-col gap-4">
        <p
          dir={dir}
          className="inline-flex w-max max-w-full animate-fade-in flex-wrap items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1.5 text-sm font-medium text-primary-soft-fg"
          key={`${language}-${currency}`}
        >
          <Eye className="size-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">{formatMoney(SAMPLE_AMOUNT)}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDate(SAMPLE_DATE, "long")}</span>
        </p>
        <DescriptionList
          items={[
            { term: t("prefs.language"), details: <span lang={language}>{languageName}</span> },
            { term: t("prefs.currency"), details: currency },
            {
              term: t("account.preferences.previewNumber"),
              details: <span className="tabular-nums">{formatNumber(SAMPLE_NUMBER)}</span>,
            },
            {
              term: t("account.preferences.previewPercent"),
              details: <span className="tabular-nums">{formatPercent(0.125, 1)}</span>,
            },
          ]}
        />
      </CardBody>
    </Card>
  );
}
