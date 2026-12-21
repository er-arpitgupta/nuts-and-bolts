import { Link } from "react-router";
import { Compass } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { EmptyState, PageContainer, buttonVariants } from "@nb/ui";
import { SearchBox } from "../search/SearchBox";

export default function NotFoundPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("errors.notFoundTitle"), noIndex: true });
  return (
    <PageContainer className="max-w-2xl py-16">
      <EmptyState
        titleAs="h1"
        icon={<Compass />}
        title={t("errors.notFoundTitle")}
        description={t("errors.notFoundBody")}
        action={
          <div className="flex w-full max-w-md flex-col gap-3">
            <SearchBox />
            <Link to="/" className={buttonVariants({ variant: "secondary" })}>
              {t("errors.goHome")}
            </Link>
          </div>
        }
      />
    </PageContainer>
  );
}
