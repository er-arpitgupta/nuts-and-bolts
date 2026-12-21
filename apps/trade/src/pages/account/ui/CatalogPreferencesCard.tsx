import type { ReactNode } from "react";
import { LayoutGrid, List } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { PAGE_SIZE_OPTIONS } from "@nb/platform/lib/pagination";
import { usePreferences, type CatalogView } from "@nb/platform/preferences/store";
import { Card, CardBody, CardHeader, SegmentedControl } from "@nb/ui";

/** Default layout and page size of product lists. */
export function CatalogPreferencesCard() {
  const { t, formatNumber } = useI18n();
  const catalogView = usePreferences((state) => state.catalogView);
  const setCatalogView = usePreferences((state) => state.setCatalogView);
  const pageSize = usePreferences((state) => state.pageSize);
  const setPageSize = usePreferences((state) => state.setPageSize);

  const views: Array<{ value: CatalogView; label: string; icon: ReactNode }> = [
    { value: "grid", label: t("prefs.gridView"), icon: <LayoutGrid aria-hidden="true" /> },
    { value: "list", label: t("prefs.listView"), icon: <List aria-hidden="true" /> },
  ];
  const sizes = PAGE_SIZE_OPTIONS.map((size) => ({
    value: String(size),
    label: formatNumber(size),
  }));

  return (
    <Card>
      <CardHeader
        title={t("account.preferences.catalogTitle")}
        description={t("account.preferences.catalogDescription")}
      />
      <CardBody className="flex flex-col divide-y divide-border">
        <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-fg">{t("prefs.catalogView")}</p>
            <p className="text-xs text-fg-subtle">{t("account.preferences.catalogViewHint")}</p>
          </div>
          <SegmentedControl
            label={t("prefs.catalogView")}
            options={views}
            value={catalogView}
            onValueChange={setCatalogView}
          />
        </div>
        <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-fg">{t("prefs.pageSize")}</p>
            <p className="text-xs text-fg-subtle">{t("account.preferences.pageSizeHint")}</p>
          </div>
          <SegmentedControl
            label={t("prefs.pageSize")}
            options={sizes}
            value={String(pageSize)}
            onValueChange={(value) => setPageSize(Number(value))}
          />
        </div>
      </CardBody>
    </Card>
  );
}
