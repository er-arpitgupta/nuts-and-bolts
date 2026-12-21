import { Link } from "react-router";
import { LogIn, Mail, RotateCcw } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { DescriptionList, buttonVariants } from "@nb/ui";
import { ApplicationStatusBadge, type TradeApplication } from "@/entities/application";

/** What an applicant sees for their application: status, decision and the next step. */
export function ApplicationStatusCard({
  application,
  onReset,
}: {
  application: TradeApplication;
  onReset: () => void;
}) {
  const { t, formatDate } = useI18n();
  const { company, decision } = application;
  const values = { company: company.legalName };

  return (
    <section
      aria-labelledby="application-result"
      aria-live="polite"
      className="flex animate-scale-in flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="application-result" className="text-base font-semibold text-fg">
            {t("apply.status.resultTitle", { reference: application.reference })}
          </h2>
          <p className="mt-0.5 text-sm text-fg-muted">
            {t("apply.status.submittedOn", { date: formatDate(application.submittedAt, "long") })}
          </p>
        </div>
        <ApplicationStatusBadge status={application.status} />
      </div>

      {application.status === "pending" && (
        <p className="text-sm text-fg">{t("apply.status.pendingBody", values)}</p>
      )}

      {decision?.outcome === "approved" && (
        <>
          <p className="text-sm text-fg">
            {t("apply.status.approvedBody", { ...values, manager: decision.accountManager.name })}
          </p>
          <DescriptionList
            items={[
              {
                term: t("company.profile.terms"),
                details: t(`invoices.terms.${decision.paymentTerms}`),
              },
              {
                term: t("apply.status.decidedOn"),
                details: formatDate(decision.decidedAt, "long"),
              },
            ]}
          />
          <Link to="/login" className={buttonVariants({ className: "w-full" })}>
            <LogIn aria-hidden="true" />
            {t("nav.signIn")}
          </Link>
        </>
      )}

      {decision?.outcome === "rejected" && (
        <>
          <p className="text-sm text-fg">{t("apply.status.rejectedBody", values)}</p>
          <div className="rounded-xl border border-danger/25 bg-danger-soft p-3 text-sm">
            <p className="font-medium text-fg">{t("approvals.reason")}</p>
            <p className="mt-0.5 whitespace-pre-line text-fg-muted">{decision.reason}</p>
          </div>
          <p className="text-sm text-fg-muted">{t("apply.status.rejectedHelp")}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link to="/contact" className={buttonVariants({ className: "w-full sm:flex-1" })}>
              <Mail aria-hidden="true" />
              {t("footer.ctaSales")}
            </Link>
            <Link
              to="/register"
              className={buttonVariants({ variant: "secondary", className: "w-full sm:flex-1" })}
            >
              {t("apply.status.reapply")}
            </Link>
          </div>
        </>
      )}

      <button
        type="button"
        onClick={onReset}
        className="inline-flex w-max cursor-pointer items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <RotateCcw className="size-4" aria-hidden="true" />
        {t("apply.status.another")}
      </button>
    </section>
  );
}
