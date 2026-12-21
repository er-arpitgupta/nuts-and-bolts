import { useId, useState } from "react";
import { CalendarClock } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Dialog } from "@nb/ui";
import {
  BNPL_PROVIDERS,
  INSTALMENTS,
  bnplProviders,
  instalmentSchedule,
  splitInstalments,
} from "./model/instalments";

/**
 * "or 4 interest-free payments of $27.30 with Klarna or Afterpay", with a dialog explaining the
 * payment schedule and the providers. Hidden when no provider accepts the amount.
 */
export function BnplMessage({ total }: { total: number }) {
  const { t, formatMoney, formatDate, formatList } = useI18n();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [now] = useState(() => new Date());
  const providers = bnplProviders(total);
  if (!providers.length) return null;
  const first = splitInstalments(total)[0] ?? 0;
  const schedule = instalmentSchedule(total, now);

  return (
    <div className="flex items-start gap-3 text-sm">
      <CalendarClock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-fg-muted">
        {t("product.bnpl.message", {
          count: INSTALMENTS,
          amount: formatMoney(first),
          providers: formatList(
            providers.map((provider) => provider.name),
            "disjunction"
          ),
        })}{" "}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="cursor-pointer font-medium text-primary hover:underline"
          aria-haspopup="dialog"
        >
          {t("common.learnMore")}
        </button>
      </p>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("product.bnpl.title", { count: INSTALMENTS })}
        description={t("product.bnpl.body", { count: INSTALMENTS })}
      >
        <div className="flex flex-col gap-6 text-sm">
          <section aria-labelledby={`${id}-schedule`}>
            <h3 id={`${id}-schedule`} className="mb-3 font-semibold text-fg">
              {t("product.bnpl.schedule", { total: formatMoney(total) })}
            </h3>
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {schedule.map((payment, index) => (
                <li key={index} className="rounded-xl border border-border bg-surface-2/60 p-3">
                  <span className="block text-xs text-fg-subtle">
                    {index === 0 ? t("product.bnpl.today") : formatDate(payment.date, "medium")}
                  </span>
                  <span className="mt-1 block font-semibold text-fg tabular-nums">
                    {formatMoney(payment.amount)}
                  </span>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby={`${id}-how`}>
            <h3 id={`${id}-how`} className="mb-2 font-semibold text-fg">
              {t("product.bnpl.howTitle")}
            </h3>
            <ol className="list-decimal space-y-1.5 ps-5 text-fg-muted">
              <li>{t("product.bnpl.step1")}</li>
              <li>{t("product.bnpl.step2")}</li>
              <li>{t("product.bnpl.step3")}</li>
            </ol>
          </section>
          <section aria-labelledby={`${id}-providers`}>
            <h3 id={`${id}-providers`} className="mb-2 font-semibold text-fg">
              {t("product.bnpl.providers")}
            </h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {BNPL_PROVIDERS.map((provider) => (
                <li key={provider.id} className="rounded-xl border border-border p-3">
                  <span className="block font-semibold text-fg">{provider.name}</span>
                  <span className="block text-xs text-fg-muted">
                    {t("product.bnpl.range", {
                      min: formatMoney(provider.min),
                      max: formatMoney(provider.max),
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <p className="text-xs text-fg-subtle">{t("product.bnpl.legal")}</p>
        </div>
      </Dialog>
    </div>
  );
}
