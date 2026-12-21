import { Alert, Card, Skeleton, Switch } from "@nb/ui";
import { useI18n } from "@nb/platform/i18n";
import type { ListSummary } from "../model/lists";

/** Estimated total, product and unit counts, and (for the owner) the sharing switch. */
export function ListSummaryBar({
  summary,
  isOwner,
  priced,
  companyName,
  onToggleShared,
}: {
  summary: ListSummary;
  isOwner: boolean;
  priced: boolean;
  companyName?: string;
  onToggleShared: (shared: boolean) => void;
}) {
  const { t, formatNumber, formatMoney } = useI18n();
  return (
    <div className="flex flex-col gap-3">
      <Card className="grid grid-cols-2 gap-x-6 gap-y-4 p-5 sm:grid-cols-[auto_auto_auto_minmax(0,1fr)] sm:items-center">
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <p className="text-sm text-fg-muted">{t("lists.estimatedTotal")}</p>
          <div
            className="mt-0.5 text-2xl font-semibold tracking-tight text-fg tabular-nums"
            aria-live="polite"
          >
            {priced ? formatMoney(summary.total) : <Skeleton className="h-8 w-28 rounded-lg" />}
          </div>
        </div>
        <dl className="contents">
          <div className="sm:border-s sm:border-border sm:ps-6">
            <dt className="text-sm text-fg-muted">{t("lists.products")}</dt>
            <dd className="mt-0.5 text-2xl font-semibold text-fg tabular-nums">
              {formatNumber(summary.lines)}
            </dd>
          </div>
          <div className="sm:border-s sm:border-border sm:ps-6">
            <dt className="text-sm text-fg-muted">{t("lists.units")}</dt>
            <dd className="mt-0.5 text-2xl font-semibold text-fg tabular-nums">
              {formatNumber(summary.units)}
            </dd>
          </div>
        </dl>
        <p className="col-span-2 text-xs text-fg-subtle sm:col-span-1 sm:text-end">
          {t("lists.estimateHint")}
        </p>
        {isOwner && (
          <Switch
            checked={summary.list.shared}
            onCheckedChange={onToggleShared}
            label={t("lists.fields.shared")}
            description={
              companyName
                ? t("lists.fields.sharedHint", { company: companyName })
                : t("lists.fields.sharedHintGeneric")
            }
            className="col-span-2 border-t border-border pt-4 sm:col-span-4"
          />
        )}
      </Card>
      {priced && summary.missing > 0 && (
        <Alert tone="warning">{t("lists.missingProducts", { count: summary.missing })}</Alert>
      )}
    </div>
  );
}
