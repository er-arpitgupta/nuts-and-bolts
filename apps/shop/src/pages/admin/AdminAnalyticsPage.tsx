import { useMemo, useState } from "react";
import { Activity, BarChart3, Eye, MousePointerClick, Trash2, Users } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import {
  Alert,
  BarChart,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Progress,
  SegmentedControl,
  Stat,
  Switch,
  toast,
} from "@nb/ui";
import {
  conversionRate,
  countByName,
  dailyCounts,
  experimentResults,
  funnel,
  isSynthetic,
  recentEvents,
  topSearches,
  uniqueVisitors,
  useAnalyticsStore,
} from "@/entities/analytics";
import { OPTIONAL_CATEGORIES, consentRates } from "@/entities/consent";
import { useConsentLogStore } from "@/entities/consent/model/log";

const PERIODS = ["7", "14", "30"] as const;
const schema = {
  days: param.enum(PERIODS, "14"),
  demo: param.enum(["1", "0"], "1"),
};
const DAY = 86_400_000;

function ShareBar({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-fg">{label}</span>
        <span className="text-fg-muted tabular-nums">{detail}</span>
      </div>
      <Progress value={value * 100} label={label} className="h-1.5" />
    </div>
  );
}

/** Back-office analytics from the local, consent-based event log (with labelled demo data). */
export default function AdminAnalyticsPage() {
  const { t, formatNumber, formatPercent, formatDate } = useI18n();
  const [{ days: period, demo }, setQuery] = useUrlState(schema);
  const days = Number(period);
  const includeSynthetic = demo === "1";
  const allEvents = useAnalyticsStore((state) => state.events);
  const consentLog = useConsentLogStore((state) => state.records);
  const [now] = useState(() => Date.now());
  const [clearing, setClearing] = useState(false);
  usePageMeta({ title: t("analytics.title"), noIndex: true });

  const events = useMemo(
    () => recentEvents(allEvents, days, now, { includeSynthetic }),
    [allEvents, days, now, includeSynthetic]
  );
  const synthetic = useMemo(() => allEvents.filter(isSynthetic).length, [allEvents]);
  const visitors = uniqueVisitors(events);
  const counts = useMemo(() => countByName(events), [events]);
  const series = useMemo(() => dailyCounts(events, days, now), [events, days, now]);
  const steps = useMemo(() => funnel(events), [events]);
  const searches = useMemo(() => topSearches(events), [events]);
  const experiments = useMemo(() => experimentResults(events), [events]);
  const decisions = useMemo(() => {
    const from = now - days * DAY;
    return consentLog.filter(
      (record) => Date.parse(record.at) >= from && (includeSynthetic || !record.synthetic)
    );
  }, [consentLog, days, now, includeSynthetic]);
  const consent = consentRates(decisions);
  const pageViews = counts.find((entry) => entry.name === "page_view")?.count ?? 0;

  return (
    <>
      <PageHeader
        title={t("analytics.title")}
        description={t("analytics.description")}
        actions={
          <Button
            variant="secondary"
            icon={<Trash2 aria-hidden="true" />}
            onClick={() => setClearing(true)}
            disabled={!allEvents.length}
          >
            {t("analytics.clear")}
          </Button>
        }
      />
      <Alert tone="info" className="mb-5">
        {t("analytics.localNote")} {t("analytics.synthetic", { count: synthetic })}
      </Alert>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          label={t("analytics.period")}
          value={period}
          onValueChange={(value) => setQuery({ days: value })}
          options={PERIODS.map((value) => ({
            value,
            label: t("analytics.days", { count: Number(value) }),
          }))}
        />
        <Switch
          checked={includeSynthetic}
          onCheckedChange={(checked) => setQuery({ demo: checked ? "1" : "0" })}
          label={t("analytics.includeDemo")}
          description={t("analytics.includeDemoHint")}
          className="max-w-xs"
        />
      </div>

      {!events.length ? (
        <EmptyState
          icon={<BarChart3 />}
          title={t("analytics.empty.title")}
          description={t("analytics.empty.body")}
        />
      ) : (
        <div className="flex flex-col gap-6">
          <section
            aria-label={t("analytics.title")}
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <Stat
              label={t("analytics.kpi.events")}
              value={formatNumber(events.length)}
              icon={<Activity />}
            />
            <Stat
              label={t("analytics.kpi.visitors")}
              value={formatNumber(visitors)}
              icon={<Users />}
              tone="info"
              hint={t("analytics.kpi.perVisitor", {
                count: formatNumber(visitors ? events.length / visitors : 0, {
                  maximumFractionDigits: 1,
                }),
              })}
            />
            <Stat
              label={t("analytics.kpi.pageViews")}
              value={formatNumber(pageViews)}
              icon={<Eye />}
              tone="accent"
            />
            <Stat
              label={t("analytics.kpi.conversion")}
              value={formatPercent(conversionRate(events), 1)}
              icon={<MousePointerClick />}
              tone="success"
              hint={t("analytics.kpi.conversionHint")}
            />
          </section>

          <Card>
            <CardHeader title={t("analytics.chart.title")} />
            <CardBody>
              <BarChart
                label={t("analytics.chart.label", {
                  from: formatDate(series[0]!.date),
                  to: formatDate(series.at(-1)!.date),
                })}
                data={series.map((day) => ({
                  label: String(day.date.getDate()),
                  value: day.count,
                }))}
                formatValue={(value) => formatNumber(value)}
                height={180}
              />
            </CardBody>
          </Card>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader
                title={t("analytics.funnel.title")}
                description={t("analytics.funnel.description")}
              />
              <CardBody>
                <ol className="flex flex-col gap-4">
                  {steps.map((step, index) => (
                    <li key={step.step} className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-medium text-fg">
                          <span className="me-2 text-fg-subtle tabular-nums">{index + 1}.</span>
                          {t(`analytics.event.${step.step}`)}
                        </span>
                        <span className="text-sm text-fg-muted tabular-nums">
                          {t("analytics.funnel.visitors", { count: step.visitors })}
                        </span>
                      </div>
                      <div
                        className="h-3 overflow-hidden rounded-full bg-surface-3"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-linear-to-r from-primary/70 to-primary transition-[width] duration-700 ease-(--ease-out-expo) rtl:bg-linear-to-l"
                          style={{
                            width: `${Math.max(step.overallRate * 100, step.visitors ? 2 : 0)}%`,
                          }}
                        />
                      </div>
                      <p className="flex flex-wrap gap-x-3 text-xs text-fg-subtle">
                        {index > 0 && (
                          <span>
                            {t("analytics.funnel.stepRate", {
                              rate: formatPercent(step.stepRate, 1),
                            })}
                          </span>
                        )}
                        <span>
                          {t("analytics.funnel.overall", {
                            rate: formatPercent(step.overallRate, 1),
                          })}
                        </span>
                      </p>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title={t("analytics.byType.title")} />
              <CardBody className="flex flex-col gap-3">
                {counts.map((entry) => (
                  <ShareBar
                    key={entry.name}
                    label={t(`analytics.event.${entry.name}`)}
                    value={entry.count / events.length}
                    detail={formatNumber(entry.count)}
                  />
                ))}
              </CardBody>
            </Card>

            <Card>
              <CardHeader title={t("analytics.search.title")} />
              <CardBody>
                {searches.length ? (
                  <table className="w-full text-sm">
                    <thead className="text-xs text-fg-muted">
                      <tr>
                        <th scope="col" className="pb-2 text-start font-medium">
                          {t("analytics.search.term")}
                        </th>
                        <th scope="col" className="pb-2 text-end font-medium">
                          {t("analytics.search.count")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {searches.map((entry) => (
                        <tr key={entry.term}>
                          <td className="py-2 text-fg">{entry.term}</td>
                          <td className="py-2 text-end text-fg tabular-nums">
                            {formatNumber(entry.count)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-sm text-fg-muted">{t("analytics.search.empty")}</p>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title={t("analytics.consent.title")}
                description={t("analytics.consent.description")}
                actions={
                  <Badge>{t("analytics.consent.decisions", { count: consent.total })}</Badge>
                }
              />
              <CardBody className="flex flex-col gap-3">
                {(["accept_all", "reject_all", "custom"] as const).map((method) => (
                  <ShareBar
                    key={method}
                    label={t(`analytics.consent.method.${method}`)}
                    value={consent.methods[method]}
                    detail={formatPercent(consent.methods[method])}
                  />
                ))}
                <div className="mt-2 border-t border-border pt-3" />
                {OPTIONAL_CATEGORIES.map((category) => (
                  <ShareBar
                    key={category}
                    label={t("analytics.consent.allowed", {
                      category: t(`consent.category.${category}.title`),
                    })}
                    value={consent.categories[category]}
                    detail={formatPercent(consent.categories[category])}
                  />
                ))}
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader
              title={t("analytics.experiments.title")}
              description={t("analytics.experiments.description")}
            />
            <CardBody className="grid gap-4 lg:grid-cols-3">
              {experiments.map((experiment) => {
                const best = Math.max(...experiment.variants.map((variant) => variant.rate));
                return (
                  <section
                    key={experiment.id}
                    aria-labelledby={`experiment-${experiment.id}`}
                    className="rounded-xl border border-border p-4"
                  >
                    <h3 id={`experiment-${experiment.id}`} className="font-semibold text-fg">
                      {t(`analytics.experiment.${experiment.id}`)}
                    </h3>
                    <table className="mt-3 w-full text-sm">
                      <thead className="text-xs text-fg-muted">
                        <tr>
                          <th scope="col" className="pb-1.5 text-start font-medium">
                            {t("analytics.experiments.variant")}
                          </th>
                          <th scope="col" className="pb-1.5 text-end font-medium">
                            {t("analytics.experiments.exposures")}
                          </th>
                          <th scope="col" className="pb-1.5 text-end font-medium">
                            {t("analytics.experiments.conversions")}
                          </th>
                          <th scope="col" className="pb-1.5 text-end font-medium">
                            {t("analytics.experiments.rate")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {experiment.variants.map((variant, index) => (
                          <tr key={variant.variant}>
                            <th scope="row" className="py-2 text-start font-medium text-fg">
                              <code className="font-mono text-xs">{variant.variant}</code>
                              {index === 0 && (
                                <span className="ms-1.5 text-xs font-normal text-fg-subtle">
                                  ({t("analytics.experiments.control")})
                                </span>
                              )}
                            </th>
                            <td className="py-2 text-end tabular-nums">
                              {formatNumber(variant.exposures)}
                            </td>
                            <td className="py-2 text-end tabular-nums">
                              {formatNumber(variant.conversions)}
                            </td>
                            <td
                              className={cn(
                                "py-2 text-end font-medium tabular-nums",
                                variant.rate === best && best > 0 && "text-success"
                              )}
                            >
                              {formatPercent(variant.rate, 1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="mt-2 text-xs text-fg-muted">
                      {experiment.uplift === null
                        ? t("analytics.experiments.noUplift")
                        : t("analytics.experiments.uplift", {
                            variant: experiment.variants[1]?.variant ?? "",
                            uplift: `${experiment.uplift >= 0 ? "+" : ""}${formatPercent(experiment.uplift, 1)}`,
                          })}
                    </p>
                  </section>
                );
              })}
            </CardBody>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        title={t("analytics.clearTitle")}
        description={t("analytics.clearBody")}
        confirmLabel={t("analytics.clear")}
        onConfirm={() => {
          useAnalyticsStore.getState().clear();
          setClearing(false);
          toast.success(t("analytics.cleared"));
        }}
      />
    </>
  );
}
