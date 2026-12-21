import { useMemo, useState } from "react";
import { Link } from "react-router";
import { GitCompareArrows, Plus } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Button,
  EmptyState,
  ErrorState,
  PageContainer,
  PageHeader,
  Skeleton,
  Switch,
  buttonVariants,
} from "@nb/ui";
import { COMPARE_LIMIT, useCatalog, useProductActivity, type Product } from "@/entities/product";
import { CompareTable } from "./ui/CompareTable";

/** Side-by-side comparison of up to COMPARE_LIMIT products picked with "Compare". */
export default function ComparePage() {
  const { t } = useI18n();
  const ids = useProductActivity((state) => state.compare);
  const clear = useProductActivity((state) => state.clearCompare);
  const catalog = useCatalog();
  const [highlight, setHighlight] = useState(false);
  const products = useMemo(
    () =>
      ids
        .map((id) => catalog.byId.get(id))
        .filter((product): product is Product => product !== undefined),
    [ids, catalog.byId]
  );

  usePageMeta({ title: t("compare.title"), noIndex: true });

  const crumbs = [{ label: t("common.home"), to: "/" }, { label: t("compare.title") }];
  const loading = catalog.isPending && ids.length > 0;

  let content;
  if (catalog.isError && ids.length)
    content = <ErrorState onRetry={() => void catalog.refetch()} />;
  else if (loading) content = <Skeleton className="h-[32rem] w-full rounded-2xl" />;
  else if (!products.length)
    content = (
      <EmptyState
        icon={<GitCompareArrows />}
        title={t("compare.emptyTitle")}
        description={t("compare.emptyBody", { count: COMPARE_LIMIT })}
        action={
          <Link to="/products" className={buttonVariants()}>
            {t("catalog.browseAll")}
          </Link>
        }
      />
    );
  else
    content = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Switch
            checked={highlight}
            onCheckedChange={setHighlight}
            label={t("compare.highlight")}
            description={t("compare.highlightHint")}
            className="max-w-md flex-row-reverse justify-end"
          />
          <p className="text-xs text-fg-subtle sm:hidden">{t("compare.scrollHint")}</p>
        </div>
        <CompareTable products={products} highlight={highlight} />
      </div>
    );

  return (
    <PageContainer>
      <PageHeader
        title={t("compare.title")}
        description={
          products.length
            ? t("compare.description", { count: products.length, limit: COMPARE_LIMIT })
            : undefined
        }
        breadcrumbs={crumbs}
        actions={
          products.length > 0 && (
            <>
              {products.length < COMPARE_LIMIT && (
                <Link to="/products" className={buttonVariants({ variant: "secondary" })}>
                  <Plus aria-hidden="true" />
                  {t("compare.addMore")}
                </Link>
              )}
              <Button variant="ghost" onClick={clear}>
                {t("common.clearAll")}
              </Button>
            </>
          )
        }
      />
      {content}
    </PageContainer>
  );
}
