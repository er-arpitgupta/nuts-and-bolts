import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { sumMoney } from "@nb/platform/lib/money";
import { BarChart, Card, CardBody, CardHeader } from "@nb/ui";

/** Bar chart of spend per month (last 6 months). */
export function DashboardSpendChart({
  months,
  className,
}: {
  months: Array<{ key: string; date: Date; total: number }>;
  className?: string;
}) {
  const { t, formatMonth, formatMoney } = useI18n();
  const total = sumMoney(months.map((month) => month.total));
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader
        title={t("dashboard.chart.title")}
        description={t("dashboard.chart.description")}
        actions={
          <span className="text-sm font-medium text-fg-muted">
            {t("dashboard.chart.total", { amount: formatMoney(total) })}
          </span>
        }
      />
      <CardBody className="mt-auto">
        <BarChart
          label={t("dashboard.chart.label")}
          data={months.map((month) => ({ label: formatMonth(month.date), value: month.total }))}
          formatValue={(value) => formatMoney(value, { compact: true })}
          height={200}
        />
      </CardBody>
    </Card>
  );
}
