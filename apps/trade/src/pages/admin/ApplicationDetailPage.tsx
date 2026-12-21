import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { Building2, Check, ExternalLink, FileQuestion, Users, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { formatAddress, countryName } from "@nb/commerce/account";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  EmptyState,
  PageHeader,
  buttonVariants,
  toast,
} from "@nb/ui";
import {
  ApplicationStatusBadge,
  employeeBandLabel,
  spendBandLabel,
  useApplication,
  type ApprovalResult,
  type TradeApplication,
} from "@/entities/application";
import { ApproveApplicationDialog } from "./ui/ApproveApplicationDialog";
import { RejectApplicationDialog } from "./ui/RejectApplicationDialog";
import { TempPasswordDialog } from "./ui/TempPasswordDialog";

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardBody>{children}</CardBody>
    </Card>
  );
}

/** The operator's decision on an application (who, when, terms or reason). */
function DecisionCard({ application }: { application: TradeApplication }) {
  const { t, formatDateTime, formatMoney } = useI18n();
  const { decision } = application;
  if (!decision) return null;
  const decided = t("apply.admin.decidedBy", {
    name: decision.decidedBy,
    date: formatDateTime(decision.decidedAt),
  });
  if (decision.outcome === "rejected")
    return (
      <Alert tone="danger" title={t("apply.status.rejected")}>
        <p>{decided}</p>
        <p className="mt-2 font-medium text-fg">{t("approvals.reason")}</p>
        <p className="whitespace-pre-line">{decision.reason}</p>
      </Alert>
    );
  return (
    <Alert
      tone="success"
      title={t("apply.admin.accountOpened")}
      action={
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/companies"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            <Building2 aria-hidden="true" />
            {t("nav.adminCompanies")}
          </Link>
          <Link to="/admin/users" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            <Users aria-hidden="true" />
            {t("nav.adminUsers")}
          </Link>
        </div>
      }
    >
      <p>{decided}</p>
      <p className="mt-1">
        {t("apply.admin.approvedTerms", {
          terms: t(`invoices.terms.${decision.paymentTerms}`),
          limit: formatMoney(decision.creditLimit, { currency: "USD" }),
          manager: decision.accountManager.name,
        })}
      </p>
    </Alert>
  );
}

/** Store operator: one trade-account application with approve / reject. */
export default function ApplicationDetailPage() {
  const { t, formatDate, formatDateTime, locale } = useI18n();
  const { applicationId } = useParams();
  const application = useApplication(applicationId);
  const [dialog, setDialog] = useState<"approve" | "reject" | null>(null);
  const [approval, setApproval] = useState<Extract<ApprovalResult, { ok: true }> | null>(null);
  usePageMeta({ title: application?.company.legalName ?? t("apply.admin.title"), noIndex: true });

  const back = { label: t("apply.admin.back"), to: "/admin/applications" };

  if (!application)
    return (
      <>
        <PageHeader title={t("apply.admin.notFoundTitle")} back={back} />
        <EmptyState
          icon={<FileQuestion />}
          title={t("apply.admin.notFoundTitle")}
          description={t("apply.admin.notFoundBody")}
          action={
            <Link to="/admin/applications" className={buttonVariants({ variant: "secondary" })}>
              {t("apply.admin.back")}
            </Link>
          }
        />
      </>
    );

  const { company, contact } = application;
  const usd = (amount: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  const na = t("common.na");

  const onApproved = (result: Extract<ApprovalResult, { ok: true }>) => {
    setDialog(null);
    setApproval(result);
    toast.success(t("apply.admin.approved", { company: result.company.name }));
  };

  return (
    <>
      <PageHeader
        title={company.legalName}
        description={t("apply.admin.submittedOn", {
          reference: application.reference,
          date: formatDateTime(application.submittedAt),
        })}
        back={back}
        badge={<ApplicationStatusBadge status={application.status} />}
        actions={
          application.status === "pending" && (
            <>
              <Button
                variant="secondary"
                icon={<X aria-hidden="true" />}
                onClick={() => setDialog("reject")}
              >
                {t("approvals.reject")}
              </Button>
              <Button icon={<Check aria-hidden="true" />} onClick={() => setDialog("approve")}>
                {t("approvals.approve")}
              </Button>
            </>
          )
        }
      />

      <div className="flex flex-col gap-5">
        <DecisionCard application={application} />

        <div className="grid gap-5 xl:grid-cols-2">
          <Section title={t("apply.section.company")}>
            <DescriptionList
              items={[
                { term: t("apply.fields.legalName"), details: company.legalName },
                { term: t("apply.fields.tradingName"), details: company.tradingName || na },
                {
                  term: t("apply.fields.taxId"),
                  details: <span className="font-mono">{company.taxId}</span>,
                },
                {
                  term: t("apply.fields.industry"),
                  details: t(`apply.industry.${company.industry}`),
                },
                {
                  term: t("apply.fields.website"),
                  details: company.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 break-all text-primary hover:underline"
                    >
                      {company.website.replace(/^https?:\/\//, "")}
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="sr-only">{t("apply.admin.newTab")}</span>
                    </a>
                  ) : (
                    na
                  ),
                },
                {
                  term: t("apply.fields.employees"),
                  details: employeeBandLabel(company.employees, t),
                },
                {
                  term: t("apply.fields.monthlySpend"),
                  details: spendBandLabel(company.monthlySpend, t, usd),
                },
              ]}
            />
          </Section>

          <div className="flex flex-col gap-5">
            <Section title={t("apply.section.contact")}>
              <DescriptionList
                items={[
                  { term: t("auth.fields.name"), details: contact.name },
                  { term: t("account.profile.jobTitle"), details: contact.jobTitle || na },
                  {
                    term: t("auth.fields.email"),
                    details: (
                      <a href={`mailto:${contact.email}`} className="text-primary hover:underline">
                        {contact.email}
                      </a>
                    ),
                  },
                  {
                    term: t("account.profile.phone"),
                    details: (
                      <a
                        href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                        className="text-primary tabular-nums hover:underline"
                        dir="ltr"
                      >
                        {contact.phone}
                      </a>
                    ),
                  },
                ]}
              />
            </Section>
            <Section title={t("apply.section.billing")}>
              <p className="text-sm text-fg">
                {formatAddress({
                  ...application.billingAddress,
                  country: countryName(application.billingAddress.country, locale),
                })}
              </p>
            </Section>
          </div>

          <Section title={t("apply.section.terms")}>
            <DescriptionList
              items={[
                {
                  term: t("apply.fields.terms"),
                  details: t(`invoices.terms.${application.requestedTerms}`),
                },
                {
                  term: t("apply.fields.referral"),
                  details: application.referral ? t(`apply.referral.${application.referral}`) : na,
                },
                {
                  term: t("apply.admin.col.submitted"),
                  details: formatDate(application.submittedAt, "long"),
                },
              ]}
            />
          </Section>

          <Section title={t("apply.fields.message")}>
            <p className="text-sm whitespace-pre-line text-fg-muted">
              {application.message || t("apply.admin.noMessage")}
            </p>
          </Section>
        </div>
      </div>

      <ApproveApplicationDialog
        open={dialog === "approve"}
        application={application}
        onClose={() => setDialog(null)}
        onApproved={onApproved}
      />
      <RejectApplicationDialog
        open={dialog === "reject"}
        application={application}
        onClose={() => setDialog(null)}
      />
      <TempPasswordDialog
        open={approval !== null}
        onClose={() => setApproval(null)}
        user={approval?.user ?? null}
        password={approval?.temporaryPassword ?? ""}
        reason="created"
      />
    </>
  );
}
