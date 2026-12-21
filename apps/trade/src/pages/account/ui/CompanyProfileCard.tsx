import { useState } from "react";
import { Building2, Pencil } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, Card, CardBody, CardHeader, DescriptionList } from "@nb/ui";
import type { Company } from "@/entities/user";
import { CompanyEditDialog } from "./CompanyEditDialog";

const YesNo = ({ value }: { value: boolean }) => {
  const { t } = useI18n();
  return (
    <Badge tone={value ? "success" : "neutral"}>{value ? t("common.yes") : t("common.no")}</Badge>
  );
};

/** Company name, tax ID, terms and checkout rules; company admins can edit some of them. */
export function CompanyProfileCard({ company, canEdit }: { company: Company; canEdit: boolean }) {
  const { t, formatDate } = useI18n();
  const [editing, setEditing] = useState(false);
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Building2 className="size-4 text-fg-subtle" aria-hidden="true" />
            {t("company.profile.title")}
          </span>
        }
        actions={
          canEdit && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Pencil />}
              onClick={() => setEditing(true)}
            >
              {t("company.profile.edit")}
            </Button>
          )
        }
      />
      <CardBody>
        <DescriptionList
          columns={2}
          items={[
            { term: t("company.profile.name"), details: company.name },
            {
              term: t("company.profile.taxId"),
              details: <span className="font-mono">{company.taxId || t("common.na")}</span>,
            },
            {
              term: t("company.profile.terms"),
              details: t(`invoices.terms.${company.paymentTerms}`),
            },
            {
              term: t("company.profile.customerSince"),
              details: formatDate(company.createdAt, "long"),
            },
            {
              term: t("company.profile.poRequired"),
              details: <YesNo value={company.poRequired} />,
            },
            { term: t("company.profile.taxExempt"), details: <YesNo value={company.taxExempt} /> },
          ]}
        />
      </CardBody>
      {canEdit && (
        <CompanyEditDialog open={editing} company={company} onClose={() => setEditing(false)} />
      )}
    </Card>
  );
}
