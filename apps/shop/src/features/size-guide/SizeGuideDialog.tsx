import { useId, useState } from "react";
import { Ruler } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Dialog, Field, Input, SegmentedControl } from "@nb/ui";
import type { RetailProduct } from "@/entities/product";
import type { FitSummary } from "@/entities/review";
import {
  APPAREL_CHART,
  SHOE_CHART,
  fromCm,
  suggestApparelSize,
  suggestShoeSize,
  toCm,
  type LengthUnit,
} from "./model/size-guide";

const cell = "border-t border-border px-3 py-2.5 text-start tabular-nums";
const head = "px-3 py-2 text-start text-xs font-semibold text-fg-muted";

function FitSummaryBlock({ fit }: { fit: FitSummary }) {
  const { t } = useI18n();
  if (!fit.total || !fit.verdict) return null;
  const parts = [
    { key: "small", label: t("reviews.fit.small"), count: fit.small },
    { key: "true", label: t("reviews.fit.true"), count: fit.true },
    { key: "large", label: t("reviews.fit.large"), count: fit.large },
  ] as const;
  return (
    <section aria-labelledby="size-guide-fit" className="rounded-xl bg-surface-2/60 p-4">
      <h3 id="size-guide-fit" className="font-semibold text-fg">
        {t("product.sizeGuide.fitTitle")}
      </h3>
      <p className="mt-1 text-sm text-fg-muted">{t(`product.sizeGuide.verdict.${fit.verdict}`)}</p>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-xs">
        {parts.map((part) => (
          <li key={part.key} className="flex flex-col gap-1">
            <span className="text-fg-muted">{part.label}</span>
            <span
              className="h-1.5 overflow-hidden rounded-full bg-surface-3"
              role="img"
              aria-label={t("product.sizeGuide.fitCount", { label: part.label, count: part.count })}
            >
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${(part.count / fit.total) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-fg-subtle">
        {t("product.sizeGuide.fitBased", { count: fit.total })}
      </p>
    </section>
  );
}

/** Size chart (cm or inches), "find your size", measuring tips and how reviewers say it fits. */
export function SizeGuideDialog({
  product,
  open,
  onClose,
  fit,
}: {
  product: Pick<RetailProduct, "title" | "sizeGuide">;
  open: boolean;
  onClose: () => void;
  fit: FitSummary;
}) {
  const { t, formatNumber } = useI18n();
  const id = useId();
  const [unit, setUnit] = useState<LengthUnit>("cm");
  const [measure, setMeasure] = useState("");
  const shoes = product.sizeGuide === "shoes";
  const length = (cm: number) => formatNumber(fromCm(cm, unit), { maximumFractionDigits: 1 });
  const range = ([min, max]: readonly [number, number]) =>
    t("product.sizeGuide.range", { min: length(min), max: length(max) });

  const typed = Number(measure.replace(",", "."));
  const suggestion =
    measure.trim() && Number.isFinite(typed)
      ? shoes
        ? suggestShoeSize(toCm(typed, unit))
        : suggestApparelSize(toCm(typed, unit))
      : undefined;
  const unitLabel = unit === "cm" ? t("product.sizeGuide.cm") : t("product.sizeGuide.inches");

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t("product.sizeGuide.title")}
      description={product.title}
    >
      <div className="flex flex-col gap-6 text-sm">
        <FitSummaryBlock fit={fit} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-fg">
            {shoes ? t("product.sizeGuide.shoesCaption") : t("product.sizeGuide.apparelCaption")}
          </h3>
          <SegmentedControl<LengthUnit>
            label={t("product.sizeGuide.units")}
            size="sm"
            value={unit}
            onValueChange={setUnit}
            options={[
              { value: "cm", label: t("product.sizeGuide.cm") },
              { value: "in", label: t("product.sizeGuide.inches") },
            ]}
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          {shoes ? (
            <table className="w-full text-sm">
              <caption className="sr-only">{t("product.sizeGuide.shoesCaption")}</caption>
              <thead className="bg-surface-2/60">
                <tr>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.eu")}
                  </th>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.uk")}
                  </th>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.usMen")}
                  </th>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.usWomen")}
                  </th>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.foot", { unit: unitLabel })}
                  </th>
                </tr>
              </thead>
              <tbody>
                {SHOE_CHART.map((row) => (
                  <tr key={row.eu}>
                    <th scope="row" className={`${cell} font-semibold text-fg`}>
                      {row.eu}
                    </th>
                    <td className={cell}>{formatNumber(row.uk)}</td>
                    <td className={cell}>{formatNumber(row.usMen)}</td>
                    <td className={cell}>{formatNumber(row.usWomen)}</td>
                    <td className={cell}>{length(row.footCm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <caption className="sr-only">{t("product.sizeGuide.apparelCaption")}</caption>
              <thead className="bg-surface-2/60">
                <tr>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.size")}
                  </th>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.chest", { unit: unitLabel })}
                  </th>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.waist", { unit: unitLabel })}
                  </th>
                  <th scope="col" className={head}>
                    {t("product.sizeGuide.hips", { unit: unitLabel })}
                  </th>
                </tr>
              </thead>
              <tbody>
                {APPAREL_CHART.map((row) => (
                  <tr key={row.size}>
                    <th scope="row" className={`${cell} font-semibold text-fg`}>
                      {row.size}
                    </th>
                    <td className={cell}>{range(row.chest)}</td>
                    <td className={cell}>{range(row.waist)}</td>
                    <td className={cell}>{range(row.hips)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <section aria-labelledby={`${id}-find`} className="rounded-xl border border-border p-4">
          <h3 id={`${id}-find`} className="mb-3 flex items-center gap-2 font-semibold text-fg">
            <Ruler className="size-4 text-primary" aria-hidden="true" />
            {t("product.sizeGuide.findTitle")}
          </h3>
          <Field
            label={
              shoes
                ? t("product.sizeGuide.findFoot", { unit: unitLabel })
                : t("product.sizeGuide.findChest", { unit: unitLabel })
            }
            className="max-w-56"
          >
            <Input
              type="text"
              inputMode="decimal"
              inputSize="sm"
              value={measure}
              onChange={(event) => setMeasure(event.target.value)}
            />
          </Field>
          <p className="mt-2 min-h-5 font-medium text-fg" aria-live="polite">
            {suggestion === undefined
              ? null
              : suggestion
                ? t("product.sizeGuide.findResult", { size: suggestion })
                : t("product.sizeGuide.findNone")}
          </p>
        </section>

        <section aria-labelledby={`${id}-measure`}>
          <h3 id={`${id}-measure`} className="mb-2 font-semibold text-fg">
            {t("product.sizeGuide.measureTitle")}
          </h3>
          <ul className="list-disc space-y-1.5 ps-5 text-fg-muted">
            {shoes ? (
              <li>{t("product.sizeGuide.measureFoot")}</li>
            ) : (
              <>
                <li>{t("product.sizeGuide.measureChest")}</li>
                <li>{t("product.sizeGuide.measureWaist")}</li>
                <li>{t("product.sizeGuide.measureHips")}</li>
              </>
            )}
            <li>{t("product.sizeGuide.measureBetween")}</li>
          </ul>
        </section>
      </div>
    </Dialog>
  );
}
