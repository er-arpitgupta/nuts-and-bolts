import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { PageHeader } from "@nb/ui";
import { useCurrentCompany, useCurrentUser } from "@/entities/user";
import { AccountDetailsCard } from "./ui/AccountDetailsCard";
import { ProfileForm } from "./ui/ProfileForm";
import { SecurityCard } from "./ui/SecurityCard";

export default function ProfilePage() {
  const { t } = useI18n();
  usePageMeta({ title: t("account.profile.title"), noIndex: true });
  const user = useCurrentUser();
  const company = useCurrentCompany();
  if (!user) return null;

  return (
    <>
      <PageHeader
        title={t("account.profile.title")}
        description={t("account.profile.description")}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <ProfileForm key={user.id} user={user} />
          <SecurityCard key={`security-${user.id}`} user={user} />
        </div>
        <div className="order-first xl:sticky xl:top-32 xl:order-none">
          <AccountDetailsCard user={user} company={company} />
        </div>
      </div>
    </>
  );
}
