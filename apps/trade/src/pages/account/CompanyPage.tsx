import { useMemo } from "react";
import { Building2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { EmptyState, PageHeader } from "@nb/ui";
import { useInvoiceStore } from "@/entities/invoice";
import { availableCredit, useOrders } from "@/entities/order";
import { useCurrentCompany, usePermissions, useUsers } from "@/entities/user";
import { useNow } from "@/pages/orders/model/useNow";
import { CompanyCreditCard } from "./ui/CompanyCreditCard";
import { CompanyManagerCard } from "./ui/CompanyManagerCard";
import { CompanyProfileCard } from "./ui/CompanyProfileCard";
import { CompanyTeamCard } from "./ui/CompanyTeamCard";

export default function CompanyPage() {
  const { t } = useI18n();
  const { user, can } = usePermissions();
  const company = useCurrentCompany();
  const users = useUsers();
  const invoices = useInvoiceStore((state) => state.invoices);
  const orders = useOrders();
  const now = useNow();
  usePageMeta({ title: t("company.title"), noIndex: true });

  const credit = useMemo(
    () => availableCredit(company, invoices, orders, now),
    [company, invoices, orders, now]
  );
  const members = useMemo(
    () =>
      users
        .filter((member) => member.companyId === company?.id)
        .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name)),
    [users, company?.id]
  );

  if (!user) return null;
  if (!company) {
    return (
      <>
        <PageHeader title={t("company.title")} />
        <EmptyState icon={<Building2 />} title={t("company.missing")} />
      </>
    );
  }

  return (
    <>
      <PageHeader title={company.name} description={t("company.description")} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <CompanyProfileCard company={company} canEdit={can("manageCompany")} />
          <CompanyTeamCard
            members={members}
            currentUserId={user.id}
            canManage={can("manageCompanyUsers")}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <CompanyCreditCard credit={credit} />
          <CompanyManagerCard manager={company.accountManager} />
        </div>
      </div>
    </>
  );
}
