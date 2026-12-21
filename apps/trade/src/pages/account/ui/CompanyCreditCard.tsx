import { Link } from "react-router";
import { ArrowRight, Landmark } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Card, CardBody, CardHeader, Money, Progress } from "@nb/ui";

/** Credit line: limit, unpaid invoices, reserved amount and what is still available. */
export function CompanyCreditCard({
  credit,
}: {
  credit: { limit: number; outstanding: number; reserved: number; available: number };
}) {
  const { t, formatPercent } = useI18n();
  const used = Math.max(credit.limit - credit.available, 0);
  const share = credit.limit > 0 ? used / credit.limit : 0;
  const tone = share > 0.9 ? "danger" : share > 0.7 ? "warning" : "primary";

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Landmark className="size-4 text-fg-subtle" aria-hidden="true" />
            {t("company.credit.title")}
          </span>
        }
        description={t("company.credit.description")}
        actions={
          <Link
            to="/account/invoices"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {t("company.credit.viewInvoices")}
            <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
          </Link>
        }
      />
      <CardBody className="flex flex-col gap-5">
        {credit.limit > 0 ? (
          <>
            <div>
              <p className="text-sm text-fg-muted">{t("company.credit.available")}</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-fg tabular-nums">
                <Money value={credit.available} />
              </p>
              <Progress
                value={used}
                max={credit.limit}
                tone={tone}
                label={t("company.credit.usage")}
                className="mt-3"
              />
              <p className="mt-1.5 text-xs text-fg-subtle">
                {t("company.credit.usedPercent", { percent: formatPercent(share) })}
              </p>
            </div>
            <dl className="flex flex-col divide-y divide-border rounded-xl bg-surface-2 px-3 text-sm">
              {(
                [
                  ["company.credit.limit", credit.limit],
                  ["company.credit.outstanding", credit.outstanding],
                  ["company.credit.reserved", credit.reserved],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-fg-muted">{t(label)}</dt>
                  <dd className="font-semibold text-fg">
                    <Money value={value} />
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="text-sm text-fg-muted">{t("company.credit.cardOnly")}</p>
        )}
      </CardBody>
    </Card>
  );
}
