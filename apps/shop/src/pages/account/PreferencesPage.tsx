import { LayoutGrid, List } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { PAGE_SIZE_OPTIONS } from "@nb/platform/lib/pagination";
import { usePreferences, type CatalogView } from "@nb/platform/preferences/store";
import { PreferencesForm } from "@nb/commerce/preferences";
import { Card, CardBody, CardHeader, Field, PageHeader, SegmentedControl, Select } from "@nb/ui";

export default function PreferencesPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("prefs.title"), noIndex: true });
  const catalogView = usePreferences((state) => state.catalogView);
  const setCatalogView = usePreferences((state) => state.setCatalogView);
  const pageSize = usePreferences((state) => state.pageSize);
  const setPageSize = usePreferences((state) => state.setPageSize);

  return (
    <>
      <PageHeader title={t("prefs.title")} description={t("account.preferences.description")} />
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader
            title={t("account.preferences.display")}
            description={t("account.preferences.instant")}
          />
          <CardBody>
            <PreferencesForm className="max-w-md" />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={t("account.preferences.catalog")} />
          <CardBody className="flex max-w-md flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg">{t("prefs.catalogView")}</span>
              <SegmentedControl<CatalogView>
                label={t("prefs.catalogView")}
                value={catalogView}
                onValueChange={setCatalogView}
                options={[
                  {
                    value: "grid",
                    label: t("prefs.gridView"),
                    icon: <LayoutGrid aria-hidden="true" />,
                  },
                  { value: "list", label: t("prefs.listView"), icon: <List aria-hidden="true" /> },
                ]}
                className="self-start"
              />
            </div>
            <Field label={t("prefs.pageSize")}>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => setPageSize(Number(value))}
                options={PAGE_SIZE_OPTIONS.map((size) => ({
                  value: String(size),
                  label: String(size),
                }))}
              />
            </Field>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
