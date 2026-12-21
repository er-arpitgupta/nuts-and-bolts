import { Languages } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Card, CardBody, CardHeader, PageHeader } from "@nb/ui";
import { useCurrentUser } from "@/entities/user";
import { PreferencesForm } from "@nb/commerce/preferences";
import { BranchPreferenceCard } from "./ui/BranchPreferenceCard";
import { CatalogPreferencesCard } from "./ui/CatalogPreferencesCard";
import { LocalePreview } from "./ui/LocalePreview";

export default function PreferencesPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("account.preferences.title"), noIndex: true });
  const user = useCurrentUser();
  if (!user) return null;

  return (
    <>
      <PageHeader
        title={t("account.preferences.title")}
        description={t("account.preferences.description")}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader
              title={
                <span className="inline-flex items-center gap-2">
                  <Languages className="size-4 text-fg-subtle" aria-hidden="true" />
                  {t("account.preferences.regionTitle")}
                </span>
              }
              description={t("account.preferences.regionDescription")}
            />
            <CardBody>
              <PreferencesForm />
            </CardBody>
          </Card>
          <CatalogPreferencesCard />
          <BranchPreferenceCard user={user} />
        </div>
        <div className="xl:sticky xl:top-32">
          <LocalePreview />
        </div>
      </div>
    </>
  );
}
